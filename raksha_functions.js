// Fixed sendAlert function with demo alert modal
function sendAlert() {
  const contactName = document.getElementById("contactName").value.trim();
  const emergencyContact = document.getElementById("emergencyContact").value.trim();
  const message = document.getElementById("message").value.trim();
  const manualLocation = document.getElementById("manualLocation").value.trim();
  const statusDiv = document.getElementById("status");

  // Validation
  if (!contactName) {
    statusDiv.innerHTML = '<div class="message error">❌ Enter emergency contact name</div>';
    return;
  }

  if (!emergencyContact || emergencyContact.length !== 10 || isNaN(emergencyContact)) {
    statusDiv.innerHTML = '<div class="message error">❌ Enter a valid 10-digit contact number</div>';
    return;
  }

  if (!message) {
    statusDiv.innerHTML = '<div class="message error">❌ Describe the emergency situation</div>';
    return;
  }

  // Show demo alert preview
  const location = manualLocation || (currentLocation ? `Lat: ${currentLocation.lat.toFixed(4)}, Lng: ${currentLocation.lng.toFixed(4)}` : "Location not captured");
  
  document.getElementById("alertFromName").innerText = contactName;
  document.getElementById("alertPhoneNumber").innerText = `+91${userPhone}`;
  document.getElementById("alertMessage").innerText = message;
  document.getElementById("alertLocation").innerText = location;
  document.getElementById("alertTime").innerText = new Date().toLocaleTimeString();
  
  // Store data for confirmation
  window.alertData = {
    contactName,
    emergencyContact,
    message,
    location,
    userPhone
  };
  
  // Show modal
  document.getElementById("alertModal").classList.add("active");
  statusDiv.innerHTML = '';
}

function closeAlertModal() {
  document.getElementById("alertModal").classList.remove("active");
}

function confirmAlert() {
  const statusDiv = document.getElementById("status");
  const data = window.alertData;
  
  statusDiv.innerHTML = '<div class="message info">⏳ Sending SOS alert...</div>';
  closeAlertModal();

  const alertMessage = `🚨 EMERGENCY ALERT from ${data.contactName}!\n\nMessage: ${data.message}\n\nUser: +91${data.userPhone}`;

  fetch("/api/raksha-alert", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      phone: data.userPhone,
      emergencyContact: data.emergencyContact,
      message: alertMessage,
      location: data.location
    })
  })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        statusDiv.innerHTML = '<div class="message success">✅ SOS Alert sent successfully!</div>';
        
        // Save the contact
        fetch("/api/save-profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: window.alertData.userPhone,
            emergencyContact: { name: window.alertData.contactName, phone: window.alertData.emergencyContact }
          })
        });

        // Reset form after delay
        setTimeout(() => {
          document.getElementById("contactName").value = "";
          document.getElementById("emergencyContact").value = "";
          document.getElementById("message").value = "";
          document.getElementById("manualLocation").value = "";
          document.getElementById("location").innerText = "Location will be captured when you send alert";
          statusDiv.innerHTML = "";
        }, 2000);
      } else {
        statusDiv.innerHTML = '<div class="message error">❌ Failed to send alert. Try again.</div>';
      }
    })
    .catch(err => {
      statusDiv.innerHTML = '<div class="message error">❌ Error: ' + err.message + '</div>';
    });
}

function goBack() {
  window.location.href = "index.html";
}

function logout() {
  localStorage.clear();
  window.location.href = "login.html";
}
