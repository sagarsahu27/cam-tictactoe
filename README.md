# MediaPipe Web Apps Collection

Interactive web applications using MediaPipe Hands for real-time hand tracking and gesture recognition, built for macOS and modern browsers.

## 🎯 Projects Included

### 1. Hand Tracking Demo (`index.html`)
- 🖐️ Real-time hand detection and tracking
- 📍 21 hand landmark points visualization
- 👥 Multi-hand support (up to 2 hands)
- 🎨 Visual feedback with connections and landmarks

### 2. Tic-Tac-Toe Game (`game.html`)
- 🎮 Interactive Tic-Tac-Toe game controlled by hand gestures
- ✍️ Draw X and O in the air with your finger
- 🤖 AI shape recognition (automatically detects X or O)
- 📊 Score tracking across multiple games
- 🎯 3x3 grid overlay for precise placement

## Features

- 📱 Responsive design
- 🚀 Runs entirely in the browser (no server needed)
- 🎨 Beautiful, modern UI
- 👆 Gesture controls (point, pinch, victory sign)

## Requirements

- Modern web browser (Chrome, Firefox, Safari, or Edge)
- Webcam access
- macOS (or any OS with a modern browser)

## How to Run

### Option 1: Using Python's built-in server
```bash
python3 -m http.server 8000
```
Then open: http://localhost:8000

### Option 2: Using Node.js http-server
```bash
# Install http-server globally (if not already installed)
npm install -g http-server

# Run the server
http-server -p 8000
```
Then open: http://localhost:8000

### Option 3: Using VS Code Live Server
1. Install the "Live Server" extension in VS Code
2. Right-click on `index.html`
3. Select "Open with Live Server"

## Usage

### Hand Tracking Demo
1. Navigate to `http://localhost:8000/index.html`
2. Click the "Start Camera" button
3. Allow camera permissions when prompted
4. Show your hands to the camera
5. Watch as MediaPipe tracks your hand landmarks in real-time

### Tic-Tac-Toe Game
1. Navigate to `http://localhost:8000/game.html`
2. Click "Start Camera"
3. Use these gestures:
   - **Point (index finger up)**: Draw X or O in the air
   - **Pinch (thumb + index)**: Clear your current drawing
   - **Victory ✌️ (index + middle)**: Submit your drawing to the board
4. The game automatically detects if you drew X or O
5. Players alternate turns
6. First to get 3 in a row wins!

## How It Works

This app uses:
- **MediaPipe Hands**: Google's ML solution for hand tracking
- **Camera Utils**: For webcam access and video streaming
- **Drawing Utils**: For visualizing hand landmarks and connections

The app detects up to 2 hands simultaneously and tracks 21 landmark points on each hand, including:
- Fingertips
- Finger joints
- Palm landmarks
- Wrist position

## Customization

You can modify the hand detection settings in `app.js`:

```javascript
hands.setOptions({
    maxNumHands: 2,              // Max number of hands to detect (1-2)
    modelComplexity: 1,          // Model complexity (0-2, higher = more accurate)
    minDetectionConfidence: 0.5, // Minimum confidence for detection
    minTrackingConfidence: 0.5   // Minimum confidence for tracking
});
```

## Browser Compatibility

- ✅ Chrome/Edge (Chromium) - Recommended
- ✅ Firefox
- ✅ Safari (macOS/iOS)
- ✅ Opera

## Security Note

For camera access to work:
- Must be served over HTTPS in production
- `localhost` and `127.0.0.1` work with HTTP in development
- File protocol (`file://`) may not work in some browsers

## 🎮 Game Controls (Tic-Tac-Toe)

| Gesture | Description | Action |
|---------|-------------|--------|
| 👆 Point | Only index finger extended | Drawing mode - trace X or O |
| 🤏 Pinch | Thumb and index touching | Clear current drawing |
| ✌️ Victory | Index and middle fingers up | Submit drawing to board |

## 🎨 How the Shape Recognition Works

The game uses advanced algorithms to analyze your air-drawn shapes:
- **O Detection**: Looks for circular patterns with consistent distance from center
- **X Detection**: Identifies crossing patterns and diagonal movements
- Falls back to current player's symbol if shape is ambiguous

## Possible Extensions

- ✅ ~~Gesture recognition~~ (Implemented in Tic-Tac-Toe)
- ✅ ~~Hand gesture controls~~ (Implemented)
- ✅ ~~Drawing with hand movements~~ (Implemented)
- Add pose detection
- Implement face mesh tracking
- Create AR effects
- Add difficulty levels (vs AI)
- Multi-player over network

## Troubleshooting

**Camera not starting:**
- Check browser permissions for camera access
- Ensure no other app is using the camera
- Try reloading the page

**Poor tracking performance:**
- Ensure good lighting
- Keep hands clearly visible
- Reduce `modelComplexity` for better performance

## License

MIT License - Feel free to use and modify!

## Resources

- [MediaPipe Hands Documentation](https://google.github.io/mediapipe/solutions/hands.html)
- [MediaPipe GitHub](https://github.com/google/mediapipe)
