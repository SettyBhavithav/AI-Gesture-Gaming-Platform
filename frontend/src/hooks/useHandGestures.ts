import { useEffect, useRef, useState, useCallback } from 'react';
import { FilesetResolver, HandLandmarker, HandLandmarkerResult } from '@mediapipe/tasks-vision';

export type GestureType = 'neutral' | 'point' | 'pinch' | 'fist' | 'open_hand';
export type Direction = 'up' | 'down' | 'left' | 'right' | null;

export interface GestureEvent {
    type: GestureType;
    direction: Direction;
    landmarks: any;
    handedness: 'Left' | 'Right' | null;
}

export const useHandGestures = () => {
    const [handLandmarker, setHandLandmarker] = useState<HandLandmarker | null>(null);
    const [gesture, setGesture] = useState<GestureEvent | null>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const requestRef = useRef<number>();

    useEffect(() => {
        const createHandLandmarker = async () => {
            try {
                console.log("Loading MediaPipe Vision Tasks...");
                // Use a specific version that is known to work well
                const vision = await FilesetResolver.forVisionTasks(
                    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
                );
                console.log("Vision Tasks Loaded. Creating HandLandmarker...");
                const landmarker = await HandLandmarker.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
                        delegate: "GPU"
                    },
                    runningMode: "VIDEO",
                    numHands: 2,
                    minHandDetectionConfidence: 0.5,
                    minHandPresenceConfidence: 0.5,
                    minTrackingConfidence: 0.5
                });
                console.log("HandLandmarker created successfully.");
                setHandLandmarker(landmarker);
            } catch (error) {
                console.error("Error creating HandLandmarker:", error);
                // Fallback to CPU if GPU fails
                try {
                    console.log("Retrying with CPU delegate...");
                    const vision = await FilesetResolver.forVisionTasks(
                        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
                    );
                    const landmarker = await HandLandmarker.createFromOptions(vision, {
                        baseOptions: {
                            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
                            delegate: "CPU"
                        },
                        runningMode: "VIDEO",
                        numHands: 2
                    });
                    setHandLandmarker(landmarker);
                    console.log("HandLandmarker created with CPU delegate.");
                } catch (retryError) {
                    console.error("Fatal error creating HandLandmarker:", retryError);
                }
            }
        };
        createHandLandmarker();
    }, []);

    const processResults = useCallback((results: HandLandmarkerResult) => {
        if (results.landmarks.length > 0) {
            const landmarks = results.landmarks[0];
            // results.handedness is Category[][]. We want the first hand's first category.
            const firstHand = results.handedness[0];
            const handedness = (firstHand && firstHand[0]) ? firstHand[0].categoryName as 'Left' | 'Right' : 'Right';

            // Keypoints
            const wrist = landmarks[0];
            const thumbTip = landmarks[4];
            const indexTip = landmarks[8];
            const middleTip = landmarks[12];
            const ringTip = landmarks[16];
            const pinkyTip = landmarks[20];

            const indexPip = landmarks[6];
            const middlePip = landmarks[10];
            const ringPip = landmarks[14];
            const pinkyPip = landmarks[18];

            const isFingerExtended = (tip: any, pip: any) => {
                const distTip = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
                const distPip = Math.hypot(pip.x - wrist.x, pip.y - wrist.y);
                return distTip > distPip;
            };

            const indexExtended = isFingerExtended(indexTip, indexPip);
            const middleExtended = isFingerExtended(middleTip, middlePip);
            const ringExtended = isFingerExtended(ringTip, ringPip);
            const pinkyExtended = isFingerExtended(pinkyTip, pinkyPip);

            // Pinch detection (Thumb + Index)
            const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
            const isPinch = pinchDist < 0.05;

            // Fist detection (All fingers curled)
            const isFist = !indexExtended && !middleExtended && !ringExtended && !pinkyExtended;

            // Point detection (Index extended, others curled)
            // Relaxed: Just check if index is extended and middle is NOT.
            const isPoint = indexExtended && !middleExtended;

            let type: GestureType = 'neutral';
            let direction: Direction = null;

            if (isFist) {
                type = 'fist';
            } else if (isPinch) {
                type = 'pinch';
                // Calculate direction for pinch too
                const dx = indexTip.x - wrist.x;
                const dy = indexTip.y - wrist.y;

                if (Math.abs(dx) > Math.abs(dy)) {
                    direction = dx > 0 ? 'left' : 'right'; // Mirror check
                } else {
                    direction = dy > 0 ? 'down' : 'up';
                }
            } else if (isPoint) {
                type = 'point';
                const dx = indexTip.x - wrist.x;
                const dy = indexTip.y - wrist.y;

                if (Math.abs(dx) > Math.abs(dy)) {
                    direction = dx > 0 ? 'left' : 'right'; // Mirror check
                } else {
                    direction = dy > 0 ? 'down' : 'up';
                }
            } else {
                type = 'open_hand';
            }

            setGesture({
                type,
                direction,
                landmarks: results.landmarks,
                handedness
            });
        } else {
            setGesture(null);
        }
    }, []);

    const detect = useCallback(() => {
        if (videoRef.current && handLandmarker) {
            if (videoRef.current.readyState >= 2) {
                const results = handLandmarker.detectForVideo(videoRef.current, performance.now());
                processResults(results);
            }
        }
        requestRef.current = requestAnimationFrame(detect);
    }, [handLandmarker, processResults]);

    useEffect(() => {
        if (handLandmarker && videoRef.current) {
            console.log("Requesting camera access...");
            navigator.mediaDevices.getUserMedia({ video: true })
                .then((stream) => {
                    console.log("Camera access granted.");
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                        videoRef.current.addEventListener('loadeddata', detect);
                    }
                })
                .catch((err) => {
                    console.error("Error accessing camera:", err);
                    alert("Could not access camera. Please allow camera permissions.");
                });
        }
        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
        };
    }, [handLandmarker, detect]);

    return { videoRef, gesture, isLoaded: !!handLandmarker, error: null };
};
