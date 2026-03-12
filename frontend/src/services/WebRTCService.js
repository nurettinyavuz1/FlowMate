/**
 * WebRTCService - Real-time communication
 * Video/audio calling, screen sharing, peer-to-peer
 */

class WebRTCService {
    constructor() {
        this.localStream = null;
        this.remoteStreams = new Map();
        this.peerConnection = null;
        this.dataChannel = null;
        this.isInitialized = false;
        this.constraints = {
            video: {
                width: { min: 640, ideal: 1280, max: 1920 },
                height: { min: 480, ideal: 720, max: 1080 },
                frameRate: { min: 15, ideal: 30, max: 60 },
                facingMode: 'user'
            },
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
                sampleRate: 48000
            }
        };
    }

    async initialize() {
        try {
            // WebRTC support kontrolü
            if (!this.isWebRTCSupported()) {
                throw new Error('WebRTC is not supported in this browser');
            }

            // ICE servers (STUN/TURN)
            this.iceServers = [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
                // TURN servers production'da eklenmeli
            ];

            this.isInitialized = true;
            return true;
        } catch (error) {
            console.error('WebRTC initialization failed:', error);
            throw error;
        }
    }

    isWebRTCSupported() {
        return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && 
                 window.RTCPeerConnection && window.RTCDataChannel);
    }

    async getLocalStream(constraints = null) {
        try {
            const streamConstraints = constraints || this.constraints;
            const stream = await navigator.mediaDevices.getUserMedia(streamConstraints);
            this.localStream = stream;
            return stream;
        } catch (error) {
            console.error('Failed to get local stream:', error);
            throw error;
        }
    }

    async getAudioOnlyStream() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: this.constraints.audio,
                video: false
            });
            return stream;
        } catch (error) {
            console.error('Failed to get audio stream:', error);
            throw error;
        }
    }

    async getVideoOnlyStream() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: false,
                video: this.constraints.video
            });
            return stream;
        } catch (error) {
            console.error('Failed to get video stream:', error);
            throw error;
        }
    }

    async getScreenShareStream() {
        try {
            if (!navigator.mediaDevices.getDisplayMedia) {
                throw new Error('Screen sharing is not supported');
            }

            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    cursor: 'always',
                    displaySurface: 'monitor'
                },
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true
                }
            });
            
            return stream;
        } catch (error) {
            console.error('Failed to get screen share stream:', error);
            throw error;
        }
    }

    async createPeerConnection() {
        try {
            const configuration = {
                iceServers: this.iceServers,
                iceCandidatePoolSize: 10
            };

            this.peerConnection = new RTCPeerConnection(configuration);

            // ICE candidate handling
            this.peerConnection.onicecandidate = (event) => {
                if (event.candidate) {
                    this.onIceCandidate(event.candidate);
                }
            };

            this.peerConnection.oniceconnectionstatechange = () => {
                this.onIceConnectionStateChange(this.peerConnection.iceConnectionState);
            };

            this.peerConnection.ontrack = (event) => {
                this.onTrack(event.streams[0]);
            };

            // Data channel
            this.dataChannel = this.peerConnection.createDataChannel('chat', {
                ordered: true,
                maxRetransmits: 3
            });

            this.dataChannel.onopen = () => {
                this.onDataChannelOpen();
            };

            this.dataChannel.onmessage = (event) => {
                this.onDataChannelMessage(event.data);
            };

            return this.peerConnection;
        } catch (error) {
            console.error('Failed to create peer connection:', error);
            throw error;
        }
    }

    async createOffer() {
        try {
            if (!this.peerConnection) {
                throw new Error('Peer connection not created');
            }

            const offer = await this.peerConnection.createOffer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: true
            });

            await this.peerConnection.setLocalDescription(offer);
            return offer;
        } catch (error) {
            console.error('Failed to create offer:', error);
            throw error;
        }
    }

    async createAnswer(offer) {
        try {
            if (!this.peerConnection) {
                throw new Error('Peer connection not created');
            }

            await this.peerConnection.setRemoteDescription(offer);
            const answer = await this.peerConnection.createAnswer();
            await this.peerConnection.setLocalDescription(answer);
            return answer;
        } catch (error) {
            console.error('Failed to create answer:', error);
            throw error;
        }
    }

    async addRemoteAnswer(answer) {
        try {
            if (!this.peerConnection) {
                throw new Error('Peer connection not created');
            }

            await this.peerConnection.setRemoteDescription(answer);
        } catch (error) {
            console.error('Failed to add remote answer:', error);
            throw error;
        }
    }

    async addIceCandidate(candidate) {
        try {
            if (!this.peerConnection) {
                throw new Error('Peer connection not created');
            }

            await this.peerConnection.addIceCandidate(candidate);
        } catch (error) {
            console.error('Failed to add ICE candidate:', error);
            throw error;
        }
    }

    // Data channel methods
    sendData(data) {
        if (!this.dataChannel || this.dataChannel.readyState !== 'open') {
            throw new Error('Data channel is not open');
        }

        const message = typeof data === 'string' ? data : JSON.stringify(data);
        this.dataChannel.send(message);
    }

    sendChatMessage(message) {
        this.sendData({
            type: 'chat',
            message,
            timestamp: new Date().toISOString()
        });
    }

    sendFile(file) {
        // File transfer implementation
        const chunkSize = 16384; // 16KB chunks
        const reader = new FileReader();
        
        reader.onload = () => {
            const chunk = reader.result;
            this.sendData({
                type: 'file-chunk',
                fileName: file.name,
                fileSize: file.size,
                chunkIndex: 0,
                totalChunks: Math.ceil(file.size / chunkSize),
                data: chunk
            });
        };

        reader.readAsArrayBuffer(file);
    }

    // Camera controls
    async switchCamera() {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(device => device.kind === 'videoinput');
            
            if (videoDevices.length < 2) {
                throw new Error('Only one camera available');
            }

            const currentDevice = videoDevices.find(device => 
                this.localStream?.getVideoTracks()[0]?.getSettings().deviceId === device.deviceId
            );

            const nextDevice = videoDevices.find(device => device !== currentDevice);
            
            if (nextDevice) {
                const newConstraints = {
                    ...this.constraints,
                    video: {
                        ...this.constraints.video,
                        deviceId: { exact: nextDevice.deviceId }
                    }
                };

                const newStream = await navigator.mediaDevices.getUserMedia(newConstraints);
                
                if (this.localStream) {
                    const videoTrack = this.localStream.getVideoTracks()[0];
                    if (videoTrack) {
                        this.localStream.removeTrack(videoTrack);
                    }
                }

                this.localStream = newStream;
                return newStream;
            }
        } catch (error) {
            console.error('Failed to switch camera:', error);
            throw error;
        }
    }

    async toggleVideo(enabled) {
        if (!this.localStream) return;

        const videoTrack = this.localStream.getVideoTracks()[0];
        if (videoTrack) {
            videoTrack.enabled = enabled;
        }
    }

    async toggleAudio(enabled) {
        if (!this.localStream) return;

        const audioTrack = this.localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = enabled;
        }
    }

    // Recording
    async startRecording() {
        try {
            if (!this.localStream) {
                throw new Error('No local stream available');
            }

            const recorder = new MediaRecorder(this.localStream, {
                mimeType: 'video/webm;codecs=vp9,opus'
            });

            const chunks = [];
            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunks.push(event.data);
                }
            };

            recorder.onstop = () => {
                const blob = new Blob(chunks, { type: 'video/webm' });
                this.onRecordingComplete(blob);
            };

            recorder.start();
            this.recorder = recorder;
            return recorder;
        } catch (error) {
            console.error('Failed to start recording:', error);
            throw error;
        }
    }

    stopRecording() {
        if (this.recorder && this.recorder.state === 'recording') {
            this.recorder.stop();
        }
    }

    // Statistics
    getStats() {
        if (!this.peerConnection) {
            return null;
        }

        return this.peerConnection.getStats().then(stats => {
            const result = {};
            
            stats.forEach(report => {
                if (report.type === 'inbound-rtp' && report.mediaType === 'video') {
                    result.video = {
                        packetsReceived: report.packetsReceived,
                        packetsLost: report.packetsLost,
                        jitter: report.jitter,
                        rtt: report.roundTripTime
                    };
                } else if (report.type === 'inbound-rtp' && report.mediaType === 'audio') {
                    result.audio = {
                        packetsReceived: report.packetsReceived,
                        packetsLost: report.packetsLost,
                        jitter: report.jitter,
                        rtt: report.roundTripTime
                    };
                } else if (report.type === 'outbound-rtp') {
                    result.outbound = {
                        packetsSent: report.packetsSent,
                        bytesSent: report.bytesSent
                    };
                }
            });

            return result;
        });
    }

    // Cleanup
    cleanup() {
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => track.stop());
            this.localStream = null;
        }

        if (this.peerConnection) {
            this.peerConnection.close();
            this.peerConnection = null;
        }

        if (this.recorder) {
            this.recorder.stop();
            this.recorder = null;
        }

        this.remoteStreams.clear();
        this.isInitialized = false;
    }

    // Event handlers (override in implementation)
    onIceCandidate(candidate) {
        console.log('ICE candidate:', candidate);
    }

    onIceConnectionStateChange(state) {
        console.log('ICE connection state:', state);
    }

    onTrack(stream) {
        console.log('Remote track received:', stream);
        this.remoteStreams.set(stream.id, stream);
    }

    onDataChannelOpen() {
        console.log('Data channel opened');
    }

    onDataChannelMessage(data) {
        console.log('Data channel message:', data);
    }

    onRecordingComplete(blob) {
        console.log('Recording completed:', blob);
    }
}

const webRTCService = new WebRTCService();
export default webRTCService;
