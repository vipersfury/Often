import { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Upload, RefreshCw, CheckCircle, XCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function FaceVerify() {
  const { token, refreshUser } = useAuth();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [selfie, setSelfie] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const headers = { Authorization: `Bearer ${token}` };

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640 } });
      videoRef.current.srcObject = s;
      setStream(s);
      setCameraActive(true);
    } catch {
      toast.error("Camera not accessible. Use file upload instead.");
    }
  };

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      setStream(null);
      setCameraActive(false);
    }
  }, [stream]);

  const capture = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    setSelfie(canvas.toDataURL("image/jpeg", 0.85));
    stopCamera();
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setSelfie(ev.target.result);
    reader.readAsDataURL(file);
  };

  const verify = async () => {
    if (!selfie) return toast.error("Please take or upload a selfie first");
    setLoading(true);
    try {
      const res = await axios.post(
        `${API}/profile/verify-face`,
        { selfie_base64: selfie },
        { headers }
      );
      setResult(res.data);
      if (res.data.verified) {
        await refreshUser();
        toast.success("Identity verified!");
        setTimeout(() => {
          navigate(res.data.user?.gender === "female" ? "/browse" : "/waiting");
        }, 2000);
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const skip = async () => {
    setLoading(true);
    try {
      await axios.post(`${API}/profile/skip-face-verify`, {}, { headers });
      await refreshUser();
      toast.success("Profile is live!");
      const user = await refreshUser();
      navigate(user?.gender === "female" ? "/browse" : "/waiting");
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container bg-background flex flex-col min-h-screen px-6 pb-10">
      <div className="pt-14 pb-6">
        <span className="text-sm font-semibold tracking-[0.3em] text-muted-foreground uppercase block mb-8">
          Step 3 of 3
        </span>
        <h1 className="text-4xl font-bold text-foreground font-manrope mb-2">Face verification</h1>
        <p className="text-muted-foreground text-base">
          Take a quick selfie to confirm you match your profile photo. This keeps the community trustworthy.
        </p>
      </div>

      <div className="flex flex-col gap-6 flex-1">
        {/* Camera area */}
        <div className="relative aspect-square rounded-3xl overflow-hidden bg-secondary/40 border border-border flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${cameraActive ? "block" : "hidden"}`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {selfie ? (
            <img
              src={selfie}
              alt="Selfie"
              data-testid="selfie-preview"
              className="w-full h-full object-cover"
            />
          ) : !cameraActive ? (
            <div className="flex flex-col items-center gap-4 text-center p-6">
              <div className="w-20 h-20 rounded-full bg-accent/15 flex items-center justify-center">
                <Camera size={32} className="text-accent" />
              </div>
              <p className="text-muted-foreground text-sm">Your selfie will appear here</p>
            </div>
          ) : null}

          {/* Overlay guide ring when camera is on */}
          {cameraActive && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-48 h-48 rounded-full border-2 border-accent/60 border-dashed" />
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex gap-3">
          {!cameraActive && !selfie && (
            <>
              <button
                data-testid="face-start-camera"
                onClick={startCamera}
                className="flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl bg-secondary hover:bg-secondary/80 text-foreground font-medium transition-colors"
              >
                <Camera size={18} /> Camera
              </button>
              <button
                data-testid="face-upload-file"
                onClick={() => fileRef.current.click()}
                className="flex-1 flex items-center justify-center gap-2 py-4 rounded-2xl bg-secondary hover:bg-secondary/80 text-foreground font-medium transition-colors"
              >
                <Upload size={18} /> Upload
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" capture="user" onChange={handleFileUpload} className="hidden" />
            </>
          )}

          {cameraActive && (
            <>
              <button
                data-testid="face-capture-btn"
                onClick={capture}
                className="flex-1 py-4 rounded-2xl bg-accent text-white font-semibold text-base active:scale-95 transition-transform"
              >
                Take Photo
              </button>
              <button onClick={stopCamera} className="p-4 rounded-2xl bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                <XCircle size={20} />
              </button>
            </>
          )}

          {selfie && !cameraActive && (
            <button
              data-testid="face-retake-btn"
              onClick={() => { setSelfie(null); setResult(null); }}
              className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-secondary text-muted-foreground hover:text-foreground transition-colors text-sm font-medium"
            >
              <RefreshCw size={16} /> Retake
            </button>
          )}
        </div>

        {/* Result */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-2xl flex items-center gap-3 ${
                result.verified ? "bg-verified/10 border border-verified/30" : "bg-destructive/10 border border-destructive/30"
              }`}
            >
              {result.verified
                ? <CheckCircle size={20} className="text-verified shrink-0" />
                : <XCircle size={20} className="text-destructive shrink-0" />}
              <div>
                <p className={`font-semibold text-sm ${result.verified ? "text-verified" : "text-destructive"}`}>
                  {result.verified ? "Verified — you're all set!" : "Photos don't match"}
                </p>
                {result.message && <p className="text-xs text-muted-foreground mt-0.5">{result.message}</p>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Trust note */}
        <div className="flex items-start gap-3 p-4 bg-secondary/20 rounded-2xl border border-border">
          <ShieldCheck size={16} className="text-verified shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            Your selfie is only used for verification and is never stored or shown to anyone.
          </p>
        </div>

        <div className="mt-auto flex flex-col gap-3">
          <button
            data-testid="face-verify-btn"
            onClick={verify}
            disabled={loading || !selfie || result?.verified}
            className="w-full bg-foreground text-background rounded-full h-14 font-semibold text-base hover:bg-foreground/90 active:scale-95 transition-transform duration-150 disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Verify Identity"}
          </button>
          <button
            data-testid="face-skip-btn"
            onClick={skip}
            disabled={loading}
            className="text-muted-foreground text-sm text-center hover:text-foreground transition-colors"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
