import React from 'react';
import { Mic, MicOff, Video, VideoOff, PhoneOff, PhoneCall, Loader2, WifiOff, User } from 'lucide-react';
import { useWebRTC } from '../hooks/useWebRTC';

interface LiveVideoCallProps {
  /** Shared ID both sides join — use the active queue token ID so doctor & patient land in the same room */
  roomId: string;
  displayName: string;
  role: 'patient' | 'doctor';
  remoteLabel?: string;
  onCallEnded?: () => void;
  accent?: 'teal' | 'indigo';
}

export const LiveVideoCall: React.FC<LiveVideoCallProps> = ({
  roomId,
  displayName,
  role,
  remoteLabel,
  onCallEnded,
  accent = 'teal',
}) => {
  const [hasJoined, setHasJoined] = React.useState(false);

  const {
    status,
    errorMessage,
    isMicOn,
    isCameraOn,
    remoteDisplayName,
    localVideoRef,
    remoteVideoRef,
    endCall,
    toggleMic,
    toggleCamera,
  } = useWebRTC({ roomId, displayName, role, enabled: hasJoined });

  // Tailwind scans for literal class strings, so accent variants are spelled out fully
  // rather than built with template literals (which Tailwind can't detect).
  const theme = accent === 'indigo'
    ? {
        badgeBg: 'bg-indigo-950',
        badgeBorder: 'border-indigo-600/50',
        icon: 'text-indigo-400',
        spinner: 'text-indigo-400',
        button: 'bg-indigo-600 hover:bg-indigo-700',
      }
    : {
        badgeBg: 'bg-teal-950',
        badgeBorder: 'border-teal-600/50',
        icon: 'text-teal-400',
        spinner: 'text-teal-400',
        button: 'bg-teal-600 hover:bg-teal-700',
      };

  const handleEndCall = () => {
    endCall();
    setHasJoined(false);
    onCallEnded?.();
  };

  if (!roomId) {
    return (
      <div className="bg-slate-950 rounded-3xl border border-slate-800 p-10 text-center text-slate-400 text-sm">
        No active consultation token yet — a live call room will open once a token is assigned.
      </div>
    );
  }

  if (!hasJoined || status === 'ended') {
    return (
      <div className="bg-slate-950 rounded-3xl border border-slate-800 p-10 text-center space-y-4">
        <div className={`w-16 h-16 rounded-full ${theme.badgeBg} border-2 ${theme.badgeBorder} flex items-center justify-center mx-auto`}>
          <Video className={`w-7 h-7 ${theme.icon}`} />
        </div>
        <div>
          <h3 className="text-white font-bold text-base">
            {status === 'ended' ? 'Call Ended' : 'Ready to start your live video consult'}
          </h3>
          <p className="text-slate-400 text-xs mt-1 max-w-sm mx-auto">
            Room: <span className="font-mono text-slate-300">{roomId}</span> — this connects you directly
            (peer-to-peer) with whoever else joins this same consult token.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setHasJoined(true)}
          className={`${theme.button} text-white font-bold px-6 py-3 rounded-xl text-xs inline-flex items-center gap-2 cursor-pointer shadow-lg`}
        >
          <PhoneCall className="w-4 h-4" />
          <span>{status === 'ended' ? 'Rejoin Call' : 'Join Video Call'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-slate-950 rounded-3xl overflow-hidden shadow-2xl border border-slate-800">
      <div className="relative aspect-video sm:aspect-21/9 bg-slate-900 flex items-center justify-center text-white">

        {/* Remote video (full frame) */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="absolute inset-0 w-full h-full object-cover bg-slate-900"
        />

        {/* Waiting / connecting state overlay */}
        {status !== 'connected' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-slate-950/90">
            {status === 'requesting-media' && (
              <>
                <Loader2 className="w-8 h-8 text-slate-400 animate-spin mb-3" />
                <p className="text-sm font-semibold text-slate-300">Requesting camera & microphone access…</p>
              </>
            )}
            {status === 'waiting-for-peer' && (
              <>
                <Loader2 className={`w-8 h-8 ${theme.spinner} animate-spin mb-3`} />
                <p className="text-sm font-semibold text-slate-200">
                  Waiting for {remoteLabel || (role === 'doctor' ? 'the patient' : 'the doctor')} to join…
                </p>
                <p className="text-[11px] text-slate-500 mt-1">Room {roomId} · Keep this tab open</p>
              </>
            )}
            {status === 'connecting' && (
              <>
                <Loader2 className={`w-8 h-8 ${theme.spinner} animate-spin mb-3`} />
                <p className="text-sm font-semibold text-slate-200">
                  Connecting to {remoteDisplayName || remoteLabel || 'peer'}…
                </p>
              </>
            )}
            {status === 'error' && (
              <>
                <WifiOff className="w-8 h-8 text-rose-400 mb-3" />
                <p className="text-sm font-semibold text-rose-300">{errorMessage || 'Something went wrong'}</p>
                <button
                  type="button"
                  onClick={() => setHasJoined(false)}
                  className="mt-3 text-xs text-slate-300 underline cursor-pointer"
                >
                  Go back
                </button>
              </>
            )}
          </div>
        )}

        {status === 'connected' && (
          <div className="absolute top-4 left-4 z-20 bg-slate-950/80 backdrop-blur-md border border-slate-800 px-3 py-1.5 rounded-xl text-[11px] font-bold text-emerald-300 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live · {remoteDisplayName || remoteLabel}
          </div>
        )}

        {/* Local self view (PiP) */}
        <div className="absolute bottom-4 right-4 w-28 sm:w-44 aspect-video bg-slate-800 rounded-2xl border-2 border-slate-700 overflow-hidden shadow-2xl z-20">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${isCameraOn ? '' : 'hidden'}`}
          />
          {!isCameraOn && (
            <div className="w-full h-full flex items-center justify-center">
              <User className="w-6 h-6 text-slate-500" />
            </div>
          )}
          <div className="absolute bottom-1 left-1.5 text-[9px] font-bold text-slate-200 bg-slate-900/70 px-1.5 py-0.5 rounded">
            You
          </div>
        </div>

        {/* Call control bar */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-950/90 backdrop-blur-md border border-slate-800 px-4 py-2 rounded-2xl flex items-center gap-3 z-20">
          <button
            type="button"
            onClick={toggleMic}
            title="Toggle Microphone"
            className={`p-3 rounded-xl cursor-pointer transition-all ${isMicOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-rose-600 text-white'}`}
          >
            {isMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={toggleCamera}
            title="Toggle Camera"
            className={`p-3 rounded-xl cursor-pointer transition-all ${isCameraOn ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-rose-600 text-white'}`}
          >
            {isCameraOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleEndCall}
            className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg"
          >
            <PhoneOff className="w-4 h-4" />
            <span>End Call</span>
          </button>
        </div>
      </div>
    </div>
  );
};
