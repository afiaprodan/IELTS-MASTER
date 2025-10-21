// /hooks/useAudioRecorder.js
import { useEffect, useRef, useState } from "react";

export default function useAudioRecorder(opts = {}) {
  const {
    enableSTT = false,
    sttLang = "en-US",
    timesliceMs = null,
    constraints = {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  } = opts;

  // ----- state -----
  const [isRecording, setIsRecording] = useState(false);
  const [blob, setBlob] = useState(null);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState(null);
  const [unsupportedReason, setUnsupportedReason] = useState(null);

  // ----- refs -----
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const chunksRef = useRef([]);
  const mimeTypeRef = useRef("");

  // STT
  const recognitionRef = useRef(null);
  const sttActiveRef = useRef(false);
  const sttFinalRef = useRef(""); // only committed finals
  const sttInterimRef = useRef(""); // latest interim string

  // ----- support checks -----
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!navigator.mediaDevices?.getUserMedia) {
      setUnsupportedReason("getUserMedia is not supported (HTTPS required).");
      return;
    }
    if (enableSTT) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR)
        setUnsupportedReason(
          "Web Speech API is not supported in this browser."
        );
    }
  }, [enableSTT]);

  // ----- helpers -----
  function pickMimeType() {
    if (window.MediaRecorder?.isTypeSupported?.("audio/webm;codecs=opus")) {
      return "audio/webm;codecs=opus";
    }
    if (window.MediaRecorder?.isTypeSupported?.("audio/webm")) {
      return "audio/webm";
    }
    return ""; // let browser choose
  }

  function startSTT() {
    if (!enableSTT) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    const r = new SR();
    recognitionRef.current = r;
    r.lang = sttLang;
    r.interimResults = true;
    r.continuous = true;

    sttFinalRef.current = "";
    sttInterimRef.current = "";
    sttActiveRef.current = true;

    r.onresult = (e) => {
      let final = sttFinalRef.current;
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) final += res[0].transcript;
        else interim += res[0].transcript;
      }
      sttFinalRef.current = final;
      sttInterimRef.current = interim;
      // show live (final + interim) in UI
      const live = (final + (interim ? " " + interim : "")).trim();
      setTranscript(live);
    };

    r.onerror = (e) => {
      // don't kill recording if STT fails
      console.warn("SpeechRecognition error:", e?.error || e);
    };
    r.onend = () => {
      sttActiveRef.current = false;
    };

    try {
      r.start();
    } catch {
      // ignore double-start errors
    }
  }

  function stopSTTPromise() {
    return new Promise((resolve) => {
      const r = recognitionRef.current;
      if (!r || !sttActiveRef.current) return resolve();

      // Some impls don't have addEventListener; fallback to onend patching.
      const handleEnd = () => {
        sttActiveRef.current = false;
        if (r.removeEventListener) {
          try {
            r.removeEventListener("end", handleEnd);
          } catch {}
        } else {
          try {
            r.onend = null;
          } catch {}
        }
        resolve();
      };

      if (r.addEventListener) r.addEventListener("end", handleEnd);
      else r.onend = handleEnd;

      try {
        r.stop();
      } catch {
        resolve();
      }
    });
  }

  // ----- API -----
  async function start() {
    setError(null);
    setBlob(null);
    setTranscript("");
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: constraints,
      });
      mediaStreamRef.current = stream;

      const mime = pickMimeType();
      mimeTypeRef.current = mime;

      const mr = new MediaRecorder(
        stream,
        mime ? { mimeType: mime } : undefined
      );
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onerror = (e) => {
        setError(e?.error?.message || "Recorder error.");
      };
      mr.onstop = () => {
        let finalBlob = null;
        try {
          finalBlob = new Blob(chunksRef.current, {
            type: mime || "audio/webm",
          });
        } catch {
          setError("Failed to create audio blob.");
        }
        setBlob(finalBlob);

        // cleanup input stream
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
      };

      mr.start(timesliceMs && timesliceMs > 0 ? timesliceMs : undefined);
      startSTT();
      setIsRecording(true);
    } catch (e) {
      setError(e?.message || "Failed to start recording.");
      setIsRecording(false);
    }
  }

  function stop() {
    return new Promise(async (resolve) => {
      // 1) Stop STT and wait for final flush
      await stopSTTPromise();
      // Tiny grace period for last token to commit
      await new Promise((r) => setTimeout(r, 120));

      // 2) Stop MediaRecorder and wait for its onstop to build the blob
      const mr = mediaRecorderRef.current;
      const recorderStopped = new Promise((res) => {
        const finish = () => {
          let finalBlob = null;
          try {
            finalBlob = new Blob(chunksRef.current, {
              type: mimeTypeRef.current || "audio/webm",
            });
          } catch {
            /* noop */
          }
          setBlob(finalBlob);
          res(finalBlob);
        };

        if (!mr || mr.state === "inactive") return finish();

        const prevOnStop = mr.onstop;
        mr.onstop = (...args) => {
          try {
            prevOnStop && prevOnStop.apply(mr, args);
          } catch {}
          finish();
        };

        try {
          mr.stop();
        } catch {
          finish();
        }
      });

      setIsRecording(false);
      const finalBlob = await recorderStopped;

      // commit final text (finals + last interim tail, if any)
      const finalText = (
        sttFinalRef.current +
        " " +
        (sttInterimRef.current || "")
      ).trim();
      setTranscript(finalText);

      // ensure stream closed
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }

      resolve({ blob: finalBlob, transcript: finalText });
    });
  }

  function reset() {
    setBlob(null);
    setTranscript("");
    setError(null);
    chunksRef.current = [];
  }

  // safety cleanup
  useEffect(() => {
    return () => {
      // stop STT
      try {
        const r = recognitionRef.current;
        if (r && sttActiveRef.current) r.stop();
      } catch {}
      recognitionRef.current = null;
      sttActiveRef.current = false;

      // stop recorder
      try {
        const mr = mediaRecorderRef.current;
        if (mr && mr.state !== "inactive") mr.stop();
      } catch {}

      // stop tracks
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
      }
    };
  }, []);

  return [
    { isRecording, blob, transcript, error, unsupportedReason },
    { start, stop, reset },
  ];
}
