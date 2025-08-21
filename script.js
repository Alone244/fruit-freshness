const fileInput = document.getElementById("file-upload");
const fileLabel = document.getElementById("file-label");
const imagePreviewContainer = document.getElementById("image-preview");
const previewImage = document.getElementById("preview-image");
const detectButton = document.getElementById("detect-button");
const loadingSpinner = document.getElementById("loading-spinner");
const resultsSection = document.getElementById("results");
const statusText = document.getElementById("status-text");
const reasonText = document.getElementById("reason-text");

detectButton.disabled = true;

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = err => reject(err);
    reader.readAsDataURL(file);
  });
}

function showMessage(message, type = "info") {
  const box = document.createElement("div");
  box.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg text-white ${
    type === "error" ? "bg-red-500" : "bg-blue-500"
  } z-50`;
  box.textContent = message;
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 5000);
}

fileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    fileLabel.textContent = file.name;
    imagePreviewContainer.classList.remove("hidden");

    const reader = new FileReader();
    reader.onload = (event) => {
      previewImage.src = event.target.result;
      detectButton.disabled = false;
    };
    reader.readAsDataURL(file);
  } else {
    fileLabel.textContent = "Click to upload an image";
    imagePreviewContainer.classList.add("hidden");
    detectButton.disabled = true;
  }
});

detectButton.addEventListener("click", async () => {
  const file = fileInput.files[0];
  if (!file) {
    showMessage("Please select an image first.", "error");
    return;
  }

  resultsSection.classList.add("hidden");
  loadingSpinner.classList.remove("hidden");
  detectButton.disabled = true;

  try {
    const base64ImageData = await fileToBase64(file);

    const response = await fetch("https://fruit-freshness-backend.onrender.com/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageData: base64ImageData,
        mimeType: file.type
      })
    });

    const result = await response.json();
    console.log("Server response:", result); // 🔍 Debugging

    // ✅ Handle error responses from backend/Gemini
    if (result.error) {
      showMessage(`Server error: ${result.error.message || "Unknown error"}`, "error");
      return;
    }

    // ✅ Handle valid candidates
    if (result.candidates && result.candidates[0].content) {
      const text = result.candidates[0].content.parts[0].text || "";

      const statusMatch = text.match(/Status: (Fresh|Spoiled)/i);
      const reasonMatch = text.match(/Reason: (.+)/i);

      statusText.textContent = statusMatch ? `Status: ${statusMatch[1]}` : "Unknown";
      reasonText.textContent = reasonMatch ? reasonMatch[1] : "Could not determine reason.";

      if (statusMatch && statusMatch[1].toLowerCase() === "fresh") {
        statusText.className = "text-lg font-bold text-green-600";
      } else if (statusMatch && statusMatch[1].toLowerCase() === "spoiled") {
        statusText.className = "text-lg font-bold text-red-600";
      } else {
        statusText.className = "text-lg font-bold text-gray-600";
      }

      resultsSection.classList.remove("hidden");
    } else {
      showMessage("Invalid response from server (no candidates).", "error");
    }
  } catch (err) {
    console.error(err);
    showMessage("Error analyzing food. Please try again.", "error");
  } finally {
    loadingSpinner.classList.add("hidden");
    detectButton.disabled = false;
  }
});
