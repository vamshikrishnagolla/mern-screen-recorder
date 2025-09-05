import React, { Component } from "react";

class App extends Component {
  state = {
    recording: false,timer:0,intervalId: null,mediaRecorder: null,
    chunks: [],
    videoURL: null,
    recordings: [],
  };

  startRecording = async () => {
    try {
      //  Ask for screen + audio permission
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      //  Setup MediaRecorder
      const mediaRecorder = new MediaRecorder(stream);
      let chunks = [];

      //  When data is available, push into chunks
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      //  When recording stops → create video URL
      mediaRecorder.onstop = () => {
        const finalVideo = new Blob(chunks, { type: "video/webm" });
        const videoURL = URL.createObjectURL(finalVideo);
        this.setState({ videoURL, chunks: [] });
      };

      // Start recording
      mediaRecorder.start();

      // Start timer logic
      const id = setInterval(() => {
        this.setState((prev) => {
          if (prev.timer + 1 >= 180) {
            this.stopRecording();
            return { timer: 180 };
          }
          return { timer: prev.timer + 1 };
        });
      }, 1000);

      //  Update state
      this.setState({
        recording: true,
        timer: 0,
        intervalId: id,
        mediaRecorder,
        chunks,
      });
    } catch (err) {
      console.error("Error starting recording:", err);
    }
  };

  stopRecording = () => {
    const { mediaRecorder, intervalId } = this.state;

    if (mediaRecorder) {
      mediaRecorder.stop(); 
    }

    clearInterval(intervalId);

    this.setState({
      recording: false,
      intervalId: null,
      timer: 0,
      mediaRecorder: null,
    });
  };

  formatTime = (seconds) => {
    const mins = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  };


  uploadRecording = async () => {
    try {
      const response = await fetch(this.state.videoURL);
      const blob = await response.blob(); // convert video URL to Blob

      const formData = new FormData();
      formData.append("video", blob, "recording.webm"); // key = "video"

      const res = await fetch("http://localhost:5000/api/recordings", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        alert("Recording uploaded successfully! ID: " + data.id);
        this.setState({ videoURL: null }); // reset after upload
      } else {
        alert("Upload failed: " + data.message);
      }
    } catch (err) {
      console.error(err);
      alert("Error uploading recording");
    }
  };


  render() {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-gray-900 text-white">
        <h1 className="text-3xl font-bold mb-6">Screen Recorder App 🎥</h1>

        {!this.state.recording ? (
          <button
            onClick={this.startRecording}
            className="px-6 py-3 bg-green-500 rounded-lg hover:bg-green-600"
          >
            ▶ Start Recording
          </button>
        ) : (
          <button
            onClick={this.stopRecording}
            className="px-6 py-3 bg-red-500 rounded-lg hover:bg-red-600"
          >
            ⏹ Stop Recording
          </button>
        )}

        {this.state.recording && (
          <div className="mt-4 text-xl font-semibold">
            ⏱ {this.formatTime(this.state.timer)}
          </div>
        )}
        {this.state.videoURL && (
          <div className="mt-6">
            <h2 className="text-xl mb-2">Preview:</h2>
            <video
              src={this.state.videoURL}
              controls
              className="border rounded-lg w-96"
            />
            <a
              href={this.state.videoURL}
              download="recording.webm"
              className="block mt-2 text-blue-400 underline"
            >
              ⬇ Download Recording
            </a>
            <button
              onClick={this.uploadRecording}
              className="mt-4 px-6 py-3 bg-purple-500 rounded-lg hover:bg-purple-600"
            >
              ☁ Upload Recording
            </button>
          </div>
        )}
        {this.state.recordings.length > 0 && (
          <div className="mt-8">
            <h2 className="text-xl mb-4">Uploaded Recordings:</h2>
            <ul>
            {this.state.recordings.map((rec) => (
                <li key={rec.id} className="mb-4">
                  <p className="font-semibold">{rec.filename}</p>
                  <video
                    src={`http://localhost:5000/${rec.filepath}`}
                    controls
                    className="border rounded-lg w-96"
                  />
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }
}

export default App;  
