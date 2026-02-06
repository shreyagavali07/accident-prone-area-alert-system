// ==========================================
// Accident-Prone Area Alert System
// ==========================================

// Global Variables
let map;
let userMarker;
let infoWindow;
let currentRiskLevel = 'Low'; // Default
let currentAreaType = 'Residential'; // Default

// Simulated Accident-Prone Zones (Lat, Lng, Radius in meters)
// These are hypothetical locations for demonstration purposes.
const accidentZones = [
    { lat: 40.7128, lng: -74.0060, radius: 500, type: 'Highway' }, // Example: NY
    { lat: 34.0522, lng: -118.2437, radius: 600, type: 'School Zone' }, // Example: LA
    { lat: 51.5074, lng: -0.1278, radius: 400, type: 'Intersection' } // Example: London
];

// ==========================================
// 1. MAP & LOCATION LOGIC
// ==========================================

function initMap() {
    // Default location (New York City)
    const defaultLoc = { lat: 40.7128, lng: -74.0060 };

    map = new google.maps.Map(document.getElementById("map"), {
        center: defaultLoc,
        zoom: 13,
        styles: [
            { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] } // Clean look
        ]
    });

    infoWindow = new google.maps.InfoWindow();

    // Render Accident Zones on Map
    accidentZones.forEach(zone => {
        new google.maps.Circle({
            strokeColor: "#FF0000",
            strokeOpacity: 0.8,
            strokeWeight: 2,
            fillColor: "#FF0000",
            fillOpacity: 0.35,
            map,
            center: { lat: zone.lat, lng: zone.lng },
            radius: zone.radius,
        });
    });

    // Setup Search Box
    const input = document.getElementById("location-search");
    const searchBox = new google.maps.places.SearchBox(input);

    map.addListener("bounds_changed", () => {
        searchBox.setBounds(map.getBounds());
    });

    searchBox.addListener("places_changed", () => {
        const places = searchBox.getPlaces();
        if (places.length == 0) return;

        const place = places[0];
        if (!place.geometry || !place.geometry.location) return;

        updateLocation(place.geometry.location);
    });

    // Click on map to simulate moving
    map.addListener("click", (e) => {
        updateLocation(e.latLng);
    });
}

// Handle "Use My Location"
document.getElementById("use-location-btn").addEventListener("click", () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const pos = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                };
                updateLocation(new google.maps.LatLng(pos.lat, pos.lng));
            },
            () => {
                handleLocationError(true, infoWindow, map.getCenter());
            }
        );
    } else {
        handleLocationError(false, infoWindow, map.getCenter());
    }
});

function handleLocationError(browserHasGeolocation, infoWindow, pos) {
    alert(browserHasGeolocation
        ? "Error: The Geolocation service failed."
        : "Error: Your browser doesn't support geolocation.");
}

// Update User Location & Trigger Analysis
function updateLocation(latLng) {
    map.setCenter(latLng);
    map.setZoom(15);

    if (userMarker) {
        userMarker.setPosition(latLng);
    } else {
        userMarker = new google.maps.Marker({
            position: latLng,
            map: map,
            title: "You are here",
            icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 10,
                fillColor: "#4285F4",
                fillOpacity: 1,
                strokeWeight: 2,
                strokeColor: "white",
            },
        });
    }

    analyzeRisk(latLng.lat(), latLng.lng());
}

// ==========================================
// 3. RISK ANALYSIS LOGIC (RULE-BASED AI)
// ==========================================

function analyzeRisk(lat, lng) {
    const hours = new Date().getHours();
    const isNight = hours < 6 || hours > 18;
    
    // 1. Check distance to known accident zones
    let nearestZone = null;
    let minDistance = Infinity;

    accidentZones.forEach(zone => {
        const dist = getDistanceFromLatLonInKm(lat, lng, zone.lat, zone.lng) * 1000; // meters
        if (dist < minDistance) {
            minDistance = dist;
            nearestZone = zone;
        }
    });

    // Simulation: If not near a predefined zone, pseudo-randomly assign an area type based on coordinates
    // This makes the demo feel dynamic without a real backend.
    if (minDistance > 1000) {
        // Deterministic random based on lat/lng to keep it consistent for the same spot
        const seed = Math.abs(Math.sin(lat * lng) * 10000); 
        if (seed % 3 < 1) currentAreaType = 'School Zone';
        else if (seed % 3 < 2) currentAreaType = 'Highway';
        else currentAreaType = 'Residential';
    } else {
        currentAreaType = nearestZone.type;
    }

    // Rule-Based Logic
    let risk = 'Low';
    let riskColor = 'risk-low';
    let reasons = [];

    // Rule 1: Proximity to Accident Zone
    if (minDistance < 500) {
        risk = 'High';
        reasons.push(`You are within ${Math.round(minDistance)}m of a known accident hotspot.`);
    } 
    // Rule 2: Night Time + Highway
    else if (isNight && currentAreaType === 'Highway') {
        risk = 'High';
        reasons.push("Night travel on highways increases accident risk.");
    }
    // Rule 3: School Zone (Day)
    else if (!isNight && currentAreaType === 'School Zone') {
        risk = 'Medium';
        reasons.push("School zone active. Children crossing.");
    }
    // Rule 4: Night + Residential
    else if (isNight && currentAreaType === 'Residential') {
        risk = 'Medium';
        reasons.push("Low visibility in residential area.");
    }
    // Default
    else {
        risk = 'Low';
        reasons.push("Conditions appear normal.");
    }

    updateUI(risk, currentAreaType, reasons);
}

// Helper: Distance Calculation (Haversine Formula)
function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
    var R = 6371; // Radius of the earth in km
    var dLat = deg2rad(lat2 - lat1);
    var dLon = deg2rad(lon2 - lon1);
    var a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    var d = R * c; // Distance in km
    return d;
}

function deg2rad(deg) {
    return deg * (Math.PI / 180);
}

// ==========================================
// 4. ALERT & SAFETY TIPS UI
// ==========================================

function updateUI(risk, areaType, reasons) {
    currentRiskLevel = risk;
    
    const indicator = document.getElementById('risk-level-indicator');
    const desc = document.getElementById('risk-description');
    const panel = document.getElementById('risk-panel');
    const tipsList = document.getElementById('safety-tips-list');
    
    // Show Panel
    panel.classList.remove('hidden');

    // Update Text
    indicator.textContent = `Risk Level: ${risk.toUpperCase()}`;
    indicator.className = 'risk-indicator'; // Reset
    indicator.classList.add(risk === 'High' ? 'risk-high' : risk === 'Medium' ? 'risk-medium' : 'risk-low');
    
    desc.innerHTML = `<strong>Area Type:</strong> ${areaType}<br><strong>Analysis:</strong> ${reasons.join(' ')}`;

    // Update Safety Tips
    tipsList.innerHTML = '';
    const tips = getSafetyTips(risk, areaType);
    tips.forEach(tip => {
        const li = document.createElement('li');
        li.textContent = tip;
        tipsList.appendChild(li);
    });
}

function getSafetyTips(risk, areaType) {
    const tips = [];
    if (risk === 'High') {
        tips.push("Reduce speed immediately.");
        tips.push("Keep 100% focus on the road. No distractions.");
    }
    if (risk === 'Medium') {
        tips.push("Stay alert for pedestrians or sudden stops.");
    }
    
    if (areaType === 'School Zone') tips.push("Watch out for children crossing.");
    if (areaType === 'Highway') tips.push("Maintain safe following distance.");
    if (areaType === 'Residential') tips.push("Drive slowly. Expect backing vehicles.");
    
    const hours = new Date().getHours();
    if (hours < 6 || hours > 18) tips.push("Turn on high beams if necessary and safe.");
    
    tips.push("Ensure seatbelts are fastened.");
    return tips;
}

// ==========================================
// 5. AI CHECKER CHATBOT
// ==========================================

const chatbotBody = document.getElementById('chatbot-body');
const chatMessages = document.getElementById('chat-messages');

document.getElementById('toggle-chat').addEventListener('click', () => {
    if (chatbotBody.style.display === 'none') {
        chatbotBody.style.display = 'flex';
        document.getElementById('toggle-chat').textContent = '-';
    } else {
        chatbotBody.style.display = 'none';
        document.getElementById('toggle-chat').textContent = '+';
    }
});

document.querySelectorAll('.quick-reply-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const question = e.target.textContent;
        addMessage(question, 'user');
        setTimeout(() => generateBotResponse(question), 500);
    });
});

function addMessage(text, sender) {
    const div = document.createElement('div');
    div.classList.add('message', sender === 'user' ? 'user-message' : 'bot-message');
    div.textContent = text;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function generateBotResponse(question) {
    let response = "";
    
    if (question.includes("safe")) {
        if (currentRiskLevel === 'Low') response = "Yes, this area currently has a Low risk level. However, always drive carefully.";
        else if (currentRiskLevel === 'Medium') response = "Caution is advised. There are moderate risk factors identified in this area.";
        else response = "NO. This is a High-Risk area. Please exercise extreme caution.";
    } else if (question.includes("risky")) {
        response = `The risk is mainly due to the area being a ${currentAreaType} and the current time of day.`;
    } else if (question.includes("Precautions")) {
        response = "Please check the Safety Guidance panel on the left for specific tips based on the current analysis.";
    } else {
        response = "I can help you analyze road safety. Try asking about the area's safety.";
    }

    addMessage(response, 'bot');
}

// ==========================================
// 6. EMERGENCY HELP FEATURE
// ==========================================

const modal = document.getElementById('emergency-modal');
const emergencyBtn = document.getElementById('emergency-btn-nav');
const closeBtn = document.querySelector('.close-modal');

emergencyBtn.addEventListener('click', () => {
    modal.classList.add('active');
});

closeBtn.addEventListener('click', () => {
    modal.classList.remove('active');
});

window.addEventListener('click', (e) => {
    if (e.target == modal) {
        modal.classList.remove('active');
    }
});

// ==========================================
// 7. REPORT & 8. FEEDBACK (LocalStorage)
// ==========================================

// Report Form
document.getElementById('report-form').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const location = document.getElementById('report-location').value;
    const type = document.getElementById('issue-type').value;
    const desc = document.getElementById('report-desc').value;

    const report = {
        id: Date.now(),
        location,
        type,
        desc,
        date: new Date().toISOString()
    };

    // Store in LocalStorage
    let reports = JSON.parse(localStorage.getItem('safety_reports') || '[]');
    reports.push(report);
    localStorage.setItem('safety_reports', JSON.stringify(reports));

    alert("Report submitted successfully! Thank you for helping keep our roads safe.");
    e.target.reset();
});

// Feedback
document.querySelectorAll('.feedback-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const val = e.target.getAttribute('data-value');
        localStorage.setItem('user_feedback', val);
        
        document.querySelectorAll('.feedback-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        
        const msg = document.getElementById('feedback-msg');
        msg.classList.remove('hidden');
        setTimeout(() => msg.classList.add('hidden'), 3000);
    });
});

// Navigation / Smooth Scroll
document.getElementById('check-areas-btn').addEventListener('click', () => {
    document.getElementById('map-section').classList.remove('hidden');
    document.getElementById('map-section').scrollIntoView({ behavior: 'smooth' });
});


// ==========================================
// FUTURE SCOPE
// ==========================================
/*
    1. Real-time Traffic Data Integration:
       - Use Google Maps Traffic Layer or Waze API to factor in congestion.
    
    2. Advanced AI Prediction:
       - Train a Machine Learning model on historical accident datasets to predict risk scores more accurately than rule-based logic.
    
    3. Government Data Integration:
       - Connect to city municipal APIs to fetch real-time data on road closures, construction, or official accident blackspots.
    
    4. Community Features:
       - Allow users to upvote/downvote reports to verify hazards.
*/
