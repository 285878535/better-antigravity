using System;
using System.Runtime.InteropServices;
using System.Threading;
using Windows.Graphics;
using Windows.Graphics.Capture;
using Windows.Graphics.DirectX;
using Windows.Graphics.DirectX.Direct3D11;
using WinRT;

namespace ObsidianPrism.WgcBridge;

/// <summary>
/// 封装 Windows.Graphics.Capture 与 Direct3D11 Staging 纹理零遮挡帧抓取。
/// </summary>
internal sealed unsafe class WgcCapturer : IDisposable
{
    private readonly int _width;
    private readonly int _height;
    private readonly object _d3dLock = new();
    private readonly object _frameLock = new();

    private IntPtr _d3dDevice;
    private IntPtr _d3dContext;
    private IntPtr _stagingTexture;
    private IDirect3DDevice? _winrtDevice;
    private GraphicsCaptureItem? _captureItem;
    private Direct3D11CaptureFramePool? _framePool;
    private GraphicsCaptureSession? _session;

    private byte[] _latestFrame;
    private bool _hasRealFrame;
    private bool _disposed;

    public event Action? TargetClosed;

    public bool HasRealFrame
    {
        get { lock (_frameLock) return _hasRealFrame; }
    }

    public WgcCapturer(int width, int height)
    {
        _width = width;
        _height = height;
        _latestFrame = new byte[width * height * 4];
    }

    public void Start(IntPtr hwnd)
    {
        CreateD3D11Device();
        CreateStagingTexture();

        // 先于 WS_EX_TOOLWINDOW 调 CreateForWindow，若返回 0x0 则退避重试最多 10 次 / 每次 200ms
        for (var attempt = 0; attempt < 10; attempt++)
        {
            _captureItem = CreateCaptureItemForWindow(hwnd);
            if (_captureItem.Size.Width > 0 && _captureItem.Size.Height > 0) break;
            _captureItem = null;
            if (attempt < 9) Thread.Sleep(200);
        }

        if (_captureItem is null)
        {
            throw new InvalidOperationException(
                "WGC CreateForWindow returned empty item (0x0); target window may be cloaked, minimized, or on a non-composited desktop.");
        }

        _captureItem.Closed += OnCaptureItemClosed;

        _framePool = Direct3D11CaptureFramePool.CreateFreeThreaded(
            _winrtDevice!,
            DirectXPixelFormat.B8G8R8A8UIntNormalized,
            2,
            new SizeInt32(_width, _height));
        _framePool.FrameArrived += OnFrameArrived;

        _session = _framePool.CreateCaptureSession(_captureItem);
        TryDisableCursorAndBorder(_session);
        _session.StartCapture();
    }

    public bool TryCopyLatestFrame(byte[] destination)
    {
        lock (_frameLock)
        {
            if (!_hasRealFrame) return false;
            Buffer.BlockCopy(_latestFrame, 0, destination, 0, _latestFrame.Length);
            return true;
        }
    }

    private void CreateD3D11Device()
    {
        var hr = NativeInterop.D3D11CreateDevice(
            IntPtr.Zero,
            NativeInterop.D3D_DRIVER_TYPE_HARDWARE,
            IntPtr.Zero,
            NativeInterop.D3D11_CREATE_DEVICE_BGRA_SUPPORT,
            IntPtr.Zero,
            0,
            NativeInterop.D3D11_SDK_VERSION,
            out _d3dDevice,
            out _,
            out _d3dContext);

        if (hr < 0)
        {
            hr = NativeInterop.D3D11CreateDevice(
                IntPtr.Zero,
                NativeInterop.D3D_DRIVER_TYPE_WARP,
                IntPtr.Zero,
                NativeInterop.D3D11_CREATE_DEVICE_BGRA_SUPPORT,
                IntPtr.Zero,
                0,
                NativeInterop.D3D11_SDK_VERSION,
                out _d3dDevice,
                out _,
                out _d3dContext);
        }
        Marshal.ThrowExceptionForHR(hr);

        var dxgiIid = NativeInterop.IID_IDXGIDevice;
        hr = Marshal.QueryInterface(_d3dDevice, ref dxgiIid, out var dxgiPtr);
        Marshal.ThrowExceptionForHR(hr);
        try
        {
            hr = NativeInterop.CreateDirect3D11DeviceFromDXGIDevice(dxgiPtr, out var winrtPtr);
            Marshal.ThrowExceptionForHR(hr);
            try
            {
                _winrtDevice = MarshalInterface<IDirect3DDevice>.FromAbi(winrtPtr);
            }
            finally
            {
                NativeInterop.SafeRelease(ref winrtPtr);
            }
        }
        finally
        {
            NativeInterop.SafeRelease(ref dxgiPtr);
        }
    }

    private void CreateStagingTexture()
    {
        var desc = new NativeInterop.D3D11_TEXTURE2D_DESC
        {
            Width = (uint)_width,
            Height = (uint)_height,
            MipLevels = 1,
            ArraySize = 1,
            Format = NativeInterop.DXGI_FORMAT_B8G8R8A8_UNORM,
            SampleCount = 1,
            SampleQuality = 0,
            Usage = NativeInterop.D3D11_USAGE_STAGING,
            BindFlags = 0,
            CPUAccessFlags = NativeInterop.D3D11_CPU_ACCESS_READ,
            MiscFlags = 0
        };
        var hr = NativeInterop.CreateTexture2D(_d3dDevice, ref desc, out _stagingTexture);
        Marshal.ThrowExceptionForHR(hr);
    }

    private static GraphicsCaptureItem CreateCaptureItemForWindow(IntPtr hwnd)
    {
        const string className = "Windows.Graphics.Capture.GraphicsCaptureItem";
        var hr = NativeInterop.WindowsCreateString(className, (uint)className.Length, out var hstring);
        Marshal.ThrowExceptionForHR(hr);
        IntPtr interopPtr = IntPtr.Zero;
        IntPtr itemPtr = IntPtr.Zero;
        try
        {
            var interopIid = NativeInterop.IID_IGraphicsCaptureItemInterop;
            hr = NativeInterop.RoGetActivationFactory(hstring, ref interopIid, out interopPtr);
            Marshal.ThrowExceptionForHR(hr);

            var itemIid = NativeInterop.IID_IGraphicsCaptureItem;
            hr = NativeInterop.CaptureItemInteropCreateForWindow(interopPtr, hwnd, ref itemIid, out itemPtr);
            Marshal.ThrowExceptionForHR(hr);

            return MarshalInterface<GraphicsCaptureItem>.FromAbi(itemPtr);
        }
        finally
        {
            NativeInterop.SafeRelease(ref itemPtr);
            NativeInterop.SafeRelease(ref interopPtr);
            if (hstring != IntPtr.Zero) NativeInterop.WindowsDeleteString(hstring);
        }
    }

    private static void TryDisableCursorAndBorder(GraphicsCaptureSession session)
    {
        try
        {
            session.IsCursorCaptureEnabled = false;
        }
        catch
        {
            // Win10 早期版本不支持时静默跳过
        }

        try
        {
            var sessionObj = (IWinRTObject)session;
            var abiPtr = sessionObj.NativeObject.ThisPtr;
            var iid3 = NativeInterop.IID_IGraphicsCaptureSession3;
            if (Marshal.QueryInterface(abiPtr, ref iid3, out var session3Ptr) == 0 && session3Ptr != IntPtr.Zero)
            {
                try
                {
                    NativeInterop.CaptureSession3PutIsBorderRequired(session3Ptr, false);
                }
                finally
                {
                    NativeInterop.SafeRelease(ref session3Ptr);
                }
            }
        }
        catch
        {
            // Win10 < 2104 不支持 IsBorderRequired 时静默降级
        }
    }

    private void OnFrameArrived(Direct3D11CaptureFramePool sender, object args)
    {
        using var frame = sender.TryGetNextFrame();
        if (frame is null) return;

        lock (_d3dLock)
        {
            if (_disposed || _d3dContext == IntPtr.Zero || _stagingTexture == IntPtr.Zero) return;

            var surfaceObj = (IWinRTObject)frame.Surface;
            var accessIid = NativeInterop.IID_IDirect3DDxgiInterfaceAccess;
            if (Marshal.QueryInterface(surfaceObj.NativeObject.ThisPtr, ref accessIid, out var accessPtr) != 0)
            {
                return;
            }

            IntPtr srcTex = IntPtr.Zero;
            try
            {
                var texIid = NativeInterop.IID_ID3D11Texture2D;
                if (NativeInterop.DxgiAccessGetInterface(accessPtr, ref texIid, out srcTex) != 0 || srcTex == IntPtr.Zero)
                {
                    return;
                }

                NativeInterop.GetTexture2DDesc(srcTex, out var srcDesc);
                var copyW = (uint)Math.Min((int)srcDesc.Width, _width);
                var copyH = (uint)Math.Min((int)srcDesc.Height, _height);
                if (copyW == 0 || copyH == 0) return;

                var box = new NativeInterop.D3D11_BOX
                {
                    Left = 0,
                    Top = 0,
                    Front = 0,
                    Right = copyW,
                    Bottom = copyH,
                    Back = 1
                };
                NativeInterop.CopySubresourceRegion(_d3dContext, _stagingTexture, 0, 0, srcTex, &box);

                if (NativeInterop.MapResource(_d3dContext, _stagingTexture, NativeInterop.D3D11_MAP_READ, out var mapped) == 0)
                {
                    try
                    {
                        var rowBytes = (int)copyW * 4;
                        var dstStride = _width * 4;
                        lock (_frameLock)
                        {
                            if (copyW < (uint)_width || copyH < (uint)_height)
                            {
                                Array.Clear(_latestFrame, 0, _latestFrame.Length);
                            }
                            for (var y = 0; y < (int)copyH; y++)
                            {
                                var srcPtr = IntPtr.Add(mapped.pData, y * (int)mapped.RowPitch);
                                Marshal.Copy(srcPtr, _latestFrame, y * dstStride, rowBytes);
                            }
                            _hasRealFrame = true;
                        }
                    }
                    finally
                    {
                        NativeInterop.UnmapResource(_d3dContext, _stagingTexture);
                    }
                }
            }
            finally
            {
                NativeInterop.SafeRelease(ref srcTex);
                NativeInterop.SafeRelease(ref accessPtr);
            }
        }
    }

    private void OnCaptureItemClosed(GraphicsCaptureItem sender, object args)
    {
        TargetClosed?.Invoke();
    }

    public void Dispose()
    {
        lock (_d3dLock)
        {
            if (_disposed) return;
            _disposed = true;

            if (_captureItem is not null)
            {
                _captureItem.Closed -= OnCaptureItemClosed;
                _captureItem = null;
            }
            if (_framePool is not null)
            {
                _framePool.FrameArrived -= OnFrameArrived;
            }
            _session?.Dispose();
            _session = null;
            _framePool?.Dispose();
            _framePool = null;
            _winrtDevice?.Dispose();
            _winrtDevice = null;

            NativeInterop.SafeRelease(ref _stagingTexture);
            NativeInterop.SafeRelease(ref _d3dContext);
            NativeInterop.SafeRelease(ref _d3dDevice);
        }
    }
}
