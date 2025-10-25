// Get DOM elements
const videoElement = document.getElementById('webcam');
const canvasElement = document.getElementById('canvas');
const canvasCtx = canvasElement.getContext('2d');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const statusDiv = document.getElementById('status');

let camera = null;
let hands = null;

// Initialize MediaPipe Hands
function initializeHands() {
    hands = new Hands({
        locateFile: (file) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
        }
    });

    hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
    });

    hands.onResults(onResults);
}

// Process results from MediaPipe
function onResults(results) {
    // Set canvas size to match video
    canvasElement.width = videoElement.videoWidth;
    canvasElement.height = videoElement.videoHeight;

    // Clear canvas
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    // Draw the video frame
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);

    // Draw hand landmarks if detected
    if (results.multiHandLandmarks) {
        for (const landmarks of results.multiHandLandmarks) {
            // Draw connections
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {
                color: '#00FF00',
                lineWidth: 5
            });
            
            // Draw landmarks
            drawLandmarks(canvasCtx, landmarks, {
                color: '#FF0000',
                lineWidth: 2,
                radius: 5
            });
        }

        // Update status
        const handCount = results.multiHandLandmarks.length;
        updateStatus(`Tracking ${handCount} hand${handCount > 1 ? 's' : ''}`, 'active');
    } else {
        updateStatus('No hands detected - show your hands to the camera', 'active');
    }

    canvasCtx.restore();
}

// Start camera and hand tracking
async function startCamera() {
    try {
        updateStatus('Initializing camera...', 'active');
        
        // Initialize hands if not already done
        if (!hands) {
            initializeHands();
        }

        // Initialize camera
        camera = new Camera(videoElement, {
            onFrame: async () => {
                await hands.send({ image: videoElement });
            },
            width: 1280,
            height: 720
        });

        await camera.start();

        // Update UI
        startBtn.disabled = true;
        stopBtn.disabled = false;
        updateStatus('Camera started - show your hands!', 'active');
    } catch (error) {
        console.error('Error starting camera:', error);
        updateStatus('Error: Could not access camera. Please check permissions.', 'error');
    }
}

// Stop camera
function stopCamera() {
    if (camera) {
        camera.stop();
        camera = null;
    }

    // Clear canvas
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

    // Update UI
    startBtn.disabled = false;
    stopBtn.disabled = true;
    updateStatus('Camera stopped', '');
}

// Update status message
function updateStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = 'status ' + type;
}

// Event listeners
startBtn.addEventListener('click', startCamera);
stopBtn.addEventListener('click', stopCamera);

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    console.log('MediaPipe Hand Tracking Demo loaded');
    updateStatus('Click "Start Camera" to begin', '');
});
