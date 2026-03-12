import { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Upload, RefreshCw, CheckCircle, XCircle, ShieldCheck, X } from "lucide-react";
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
      toast.error("Camera not accessible. Upload a photo instead.");
    }
  };

  const stopCamera = useCallback(() => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
    setCameraActive(false);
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
    reader.onload = ev => setSelfie(ev.target.result);
    reader.readAsDataURL(file);
  };

  const verify = async () => {
    if (!selfie) return toast.error("Please take or upload a selfie first");
    setLoading(true);
    try {
      const res = await axios.post(`${API}/profile/verify-face`, { selfie_base64: selfie }, { headers });
      setResult(res.data);
      if (res.data.verified) {
        const u = await refreshUser();
        toast.success("Identity verified!");
        setTimeout(() => navigate(u?.gender === "female" ? "/browse" : "/waiting"), 1800);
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
      const u = await refreshUser();
      navigate(u?.gender === "female" ? "/browse" : "/waiting");
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container bg-background flex flex-col min-h-screen px-6 pb-10">
      <div className="pt-12 pb-6">
        <span className="text-xs font-bold uppercase tracking-[0.2em] block mb-8" style={{ color: "#E99693" }}>Step 3 of 3</span>
        <h1 className="text-3xl font-bold text-foreground font-manrope mb-2">Face verification</h1>
        <p className="text-sm" style={{ color: "#5B5E6E" }}>
          Take a quick selfie to confirm you match your profile photo.
        </p>
      </div>

      <div className="flex flex-col gap-5 flex-1">
        {/* Camera */}
        <div className="relative aspect-square rounded-3xl overflow-hidden border flex items-center justify-center"
          style={{ borderColor: "#E0DEDC", backgroundColor: "#F8F6F2" }}>
          <video ref={videoRef} autoPlay playsInline muted
            className={`w-full h-full object-cover ${cameraActive ? "block" : "hidden"}`} />
          <canvas ref={canvasRef} className="hidden" />
          {selfie ? (
            <img src={selfie} alt="Selfie" data-testid="selfie-preview" className="w-full h-full object-cover" />
          ) : !cameraActive ? (
            <div className="flex flex-col items-center gap-3 text-center p-6">
              <div className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ backgroundColor: "rgba(233,150,147,0.1)" }}>
                <Camera size={28} style={{ color: "#E99693" }} />
              </div>
              <p className="text-sm" style={{ color: "#5B5E6E" }}>Your selfie will appear here</p>
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-52 h-52 rounded-full border-2 border-dashed" style={{ borderColor: "rgba(233,150,147,0.6)" }} />
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex gap-3">
          {!cameraActive && !selfie && (
            <>
              <button data-testid="face-start-camera" onClick={startCamera}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl border font-medium text-sm transition-colors"
                style={{ borderColor: "#E0DEDC", color: "#2A3651", backgroundColor: "#fff" }}>
                <Camera size={17} /> Camera
              </button>
              <button data-testid="face-upload-file" onClick={() => fileRef.current.click()}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl border font-medium text-sm transition-colors"
                style={{ borderColor: "#E0DEDC", color: "#2A3651", backgroundColor: "#fff" }}>
                <Upload size={17} /> Upload
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" capture="user" onChange={handleFileUpload} className="hidden" />
            </>
          )}
          {cameraActive && (
            <>
              <button data-testid="face-capture-btn" onClick={capture}
                className="flex-1 py-3.5 rounded-2xl font-semibold text-sm active:scale-95 transition-transform text-white"
                style={{ backgroundColor: "#E99693" }}>Take Photo</button>
              <button onClick={stopCamera} className="p-3.5 rounded-2xl border" style={{ borderColor: "#E0DEDC", color: "#5B5E6E" }}>
                <X size={18} />
              </button>
            </>
          )}
          {selfie && !cameraActive && (
            <button data-testid="face-retake-btn" onClick={() => { setSelfie(null); setResult(null); }}
              className="flex items-center gap-2 px-4 py-3 rounded-2xl border text-sm font-medium"
              style={{ borderColor: "#E0DEDC", color: "#5B5E6E" }}>
              <RefreshCw size={15} /> Retake
            </button>
          )}
        </div>

        <AnimatePresence>
          {result && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-2xl flex items-center gap-3 border"
              style={result.verified
                ? { backgroundColor: "rgba(45,184,134,0.06)", borderColor: "rgba(45,184,134,0.3)" }
                : { backgroundColor: "rgba(239,68,68,0.06)", borderColor: "rgba(239,68,68,0.3)" }}>
              {result.verified
                ? <CheckCircle size={18} style={{ color: "#2DB886" }} className="shrink-0" />
                : <XCircle size={18} className="text-destructive shrink-0" />}
              <div>
                <p className="font-semibold text-sm" style={{ color: result.verified ? "#2DB886" : undefined }}>
                  {result.verified ? "Verified — you're all set!" : "Photos don't match"}
                </p>
                {result.message && <p className="text-xs mt-0.5" style={{ color: "#5B5E6E" }}>{result.message}</p>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-start gap-3 p-4 rounded-2xl border" style={{ backgroundColor: "#F8F6F2", borderColor: "#E0DEDC" }}>
          <ShieldCheck size={15} style={{ color: "#2DB886" }} className="shrink-0 mt-0.5" />
          <p className="text-xs" style={{ color: "#5B5E6E" }}>
            Your selfie is only used for verification and is never stored or shown to others.
          </p>
        </div>

        <div className="mt-auto flex flex-col gap-3">
          <button data-testid="face-verify-btn" onClick={verify}
            disabled={loading || !selfie || result?.verified}
            className="w-full rounded-full h-14 font-semibold text-base transition-all active:scale-95 disabled:opacity-50"
            style={{ background: "#2A3651", color: "#F8F6F2" }}>
            {loading ? "Verifying..." : "Verify Identity"}
          </button>
          <button data-testid="face-skip-btn" onClick={skip} disabled={loading}
            className="text-sm text-center transition-colors" style={{ color: "#5B5E6E" }}>
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
}
