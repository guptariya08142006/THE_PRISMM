import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export type CallStatus = 'idle' | 'requesting-media' | 'waiting-for-peer' | 'connecting' | 'connected' | 'ended' | 'error';

interface UseWebRTCOptions {
  roomId: string;
  displayName: string;
  role: 'patient' | 'doctor';
  /** Only starts the camera / connects once this is true — lets the caller gate on "Join Call" */
  enabled: boolean;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function useWebRTC({ roomId, displayName, role, enabled }: UseWebRTCOptions) {
  const [status, setStatus] = useState<CallStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [remoteDisplayName, setRemoteDisplayName] = useState<string | null>(null);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remotePeerSocketIdRef = useRef<string | null>(null);

  const cleanup = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;

    localStreamRef.current?.getTracks().forEach(track => track.stop());
    localStreamRef.current = null;

    if (socketRef.current) {
      socketRef.current.emit('call:leave', { roomId });
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    remotePeerSocketIdRef.current = null;
    setRemoteDisplayName(null);
  }, [roomId]);

  const createPeerConnection = useCallback((targetSocketId: string) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);

    localStreamRef.current?.getTracks().forEach(track => {
      pc.addTrack(track, localStreamRef.current!);
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socketRef.current?.emit('call:signal', {
          roomId,
          to: targetSocketId,
          signal: { type: 'ice-candidate', candidate: event.candidate },
        });
      }
    };

    pc.ontrack = (event) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
      setStatus('connected');
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        setStatus('ended');
      }
    };

    pcRef.current = pc;
    return pc;
  }, [roomId]);

  const startCall = useCallback(async () => {
    setStatus('requesting-media');
    setErrorMessage(null);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    } catch (err) {
      setErrorMessage('Camera / microphone access was blocked. Please allow permissions and try again.');
      setStatus('error');
      return;
    }

    localStreamRef.current = stream;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
    }

    const socket = io({ path: '/socket.io' });
    socketRef.current = socket;

    socket.on('connect', () => {
      setStatus('waiting-for-peer');
      socket.emit('call:join', { roomId, displayName, role });
    });

    // Peers already in the room when we joined — we are the one who initiates the offer
    socket.on('call:room-peers', async (peers: { socketId: string; displayName: string; role: string }[]) => {
      if (peers.length === 0) return;
      const peer = peers[0];
      remotePeerSocketIdRef.current = peer.socketId;
      setRemoteDisplayName(peer.displayName);
      setStatus('connecting');

      const pc = createPeerConnection(peer.socketId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('call:signal', { roomId, to: peer.socketId, signal: { type: 'offer', sdp: offer } });
    });

    // Someone joined after us — wait for their offer
    socket.on('call:peer-joined', (peer: { socketId: string; displayName: string; role: string }) => {
      remotePeerSocketIdRef.current = peer.socketId;
      setRemoteDisplayName(peer.displayName);
      setStatus('connecting');
    });

    socket.on('call:signal', async ({ from, signal }: { from: string; signal: any }) => {
      remotePeerSocketIdRef.current = from;
      let pc = pcRef.current;

      if (signal.type === 'offer') {
        if (!pc) pc = createPeerConnection(from);
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('call:signal', { roomId, to: from, signal: { type: 'answer', sdp: answer } });
      } else if (signal.type === 'answer' && pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      } else if (signal.type === 'ice-candidate' && pc) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
        } catch {
          // Benign if it arrives before remote description is set
        }
      }
    });

    socket.on('call:peer-left', () => {
      setStatus('ended');
      setRemoteDisplayName(null);
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      pcRef.current?.close();
      pcRef.current = null;
    });
  }, [roomId, displayName, role, createPeerConnection]);

  const endCall = useCallback(() => {
    cleanup();
    setStatus('ended');
  }, [cleanup]);

  const toggleMic = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsMicOn(track.enabled);
    }
  }, []);

  const toggleCamera = useCallback(() => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setIsCameraOn(track.enabled);
    }
  }, []);

  useEffect(() => {
    if (enabled && status === 'idle') {
      startCall();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  useEffect(() => {
    return () => {
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    status,
    errorMessage,
    isMicOn,
    isCameraOn,
    remoteDisplayName,
    localVideoRef,
    remoteVideoRef,
    startCall,
    endCall,
    toggleMic,
    toggleCamera,
  };
}
