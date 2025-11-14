import React, { useEffect, useRef } from 'react';
import { GestureEvent } from '../hooks/useHandGestures';

interface Props {
    gesture: GestureEvent | null;
    videoRef: React.RefObject<HTMLVideoElement>;
}

export const GestureVisualizer: React.FC<Props> = ({ gesture, videoRef }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const video = videoRef.current;
        if (!canvas || !video || !gesture) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw landmarks
        if (gesture.landmarks && gesture.landmarks.length > 0) {
            for (const landmarks of gesture.landmarks) {
                for (const point of landmarks) {
                    ctx.beginPath();
                    ctx.arc(point.x * canvas.width, point.y * canvas.height, 5, 0, 2 * Math.PI);
                    ctx.fillStyle = '#00FF00';
                    ctx.fill();
                }
            }
        }

        // Draw gesture text
        ctx.font = '30px Arial';
        ctx.fillStyle = 'red';
        ctx.fillText(`Gesture: ${gesture.type}`, 10, 50);

    }, [gesture, videoRef]);

    return <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full pointer-events-none" />;
};
