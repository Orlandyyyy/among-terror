// =====================================================================
// Chat de voz: WebRTC entre todos los jugadores de la sala (señalización por el servidor)
// =====================================================================
import { attachVoice, detachVoice, initAudio, AC, micLevelOf } from './audio.js';

const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
export const V = { stream: null, peers: new Map(), myId: null, send: null, muted: false, mode: 'open', ptt: false, deviceId: '', status: 'off', analyser: null, buf: null, level: 0 };

export async function getMic(deviceId = V.deviceId) {
  try {
    if (V.stream) V.stream.getTracks().forEach(t => t.stop());
    V.stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: deviceId ? { exact: deviceId } : undefined, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    V.deviceId = deviceId; V.status = 'on';
    initAudio(); const src = AC.createMediaStreamSource(V.stream); V.analyser = AC.createAnalyser(); V.analyser.fftSize = 512; V.buf = new Uint8Array(512); src.connect(V.analyser);
    // reemplazar la pista en las conexiones existentes
    const track = V.stream.getAudioTracks()[0];
    for (const p of V.peers.values()) { const tr = p.pc.getTransceivers().find(t => t.receiver.track?.kind === 'audio'); if (tr) { tr.sender.replaceTrack(track); if (tr.direction !== 'sendrecv') tr.direction = 'sendrecv'; } }
    applyTx(); return true;
  } catch (e) { V.status = 'denied'; console.warn('Micrófono no disponible', e); return false; }
}
export async function listMics() { try { return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput'); } catch { return []; } }
export function transmitting() { return V.status === 'on' && !V.muted && (V.mode === 'open' || V.ptt); }
export function applyTx() { if (V.stream) V.stream.getAudioTracks().forEach(t => t.enabled = transmitting()); }
export function myLevel() { if (!V.analyser || !transmitting()) return 0; V.level = V.level * .7 + micLevelOf(V.analyser, V.buf) * .3; return V.level; }

function makePeer(id, initiator) {
  const pc = new RTCPeerConnection({ iceServers: ICE });
  const p = { pc, id, polite: V.myId > id, making: false };
  const track = V.stream?.getAudioTracks()[0];
  if (initiator) { if (track) pc.addTrack(track, V.stream); else pc.addTransceiver('audio', { direction: 'sendrecv' }); }
  pc.onicecandidate = e => { if (e.candidate) V.send({ t: 'rtc', to: id, data: { ice: e.candidate } }); };
  pc.ontrack = e => attachVoice(id, e.streams[0] || new MediaStream([e.track]));
  pc.onnegotiationneeded = async () => { try { p.making = true; await pc.setLocalDescription(); V.send({ t: 'rtc', to: id, data: { sdp: pc.localDescription } }); } catch (e) { console.warn(e); } finally { p.making = false; } };
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') pc.restartIce?.(); };
  V.peers.set(id, p); return p;
}
export async function onSignal(from, data) {
  let p = V.peers.get(from) || makePeer(from, false); const pc = p.pc;
  try {
    if (data.sdp) {
      const collision = data.sdp.type === 'offer' && (p.making || pc.signalingState !== 'stable');
      if (collision && !p.polite) return;
      await pc.setRemoteDescription(data.sdp);
      if (data.sdp.type === 'offer') { const tr = pc.getTransceivers().find(t => t.receiver.track?.kind === 'audio'); const track = V.stream?.getAudioTracks()[0]; if (tr && track && !tr.sender.track) { await tr.sender.replaceTrack(track); tr.direction = 'sendrecv'; } }
      if (data.sdp.type === 'offer') { await pc.setLocalDescription(); V.send({ t: 'rtc', to: from, data: { sdp: pc.localDescription } }); }
    } else if (data.ice) { try { await pc.addIceCandidate(data.ice); } catch { } }
  } catch (e) { console.warn('rtc', e); }
}
// Mantiene una conexión con cada jugador humano de la sala
export function syncPeers(ids) {
  for (const id of ids) if (id !== V.myId && !V.peers.has(id) && V.myId < id) makePeer(id, true);
  for (const id of [...V.peers.keys()]) if (!ids.includes(id)) dropPeer(id);
}
export function dropPeer(id) { const p = V.peers.get(id); if (!p) return; try { p.pc.close(); } catch { } V.peers.delete(id); detachVoice(id); }
export function dropAll() { for (const id of [...V.peers.keys()]) dropPeer(id); }
