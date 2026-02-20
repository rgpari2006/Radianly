// Initialize Icons
lucide.createIcons();

// Gemini API Configuration
const apiKey = "AIzaSyAngRe_gdTdSRhAC9YdJdA-TzEnhb5k3zQ"; // API Key injected by environment

// State Management
const state = {
    userName: '',
    device: {
        name: '',
        type: '',
        class: ''
    },
    tech: {
        power: 0,
        usage: 0,
        distance: 0,
        battery: 0
    },
    score: 0,
    exposureStatus: ''
};

// Navigation
function goToPage(pageNumber) {
    // Validation Logic
    if(pageNumber === 2) {
        const nameInput = document.getElementById('userName').value.trim();
        if(!nameInput) {
            document.getElementById('nameError').classList.remove('hidden');
            return;
        }
        state.userName = nameInput;
    }

    if(pageNumber === 3) {
        const dName = document.getElementById('deviceName').value.trim();
        const dType = document.getElementById('deviceType').value;
        const dClass = document.getElementById('btClass').value;
        
        if(!dName || !dType || !dClass) {
            document.getElementById('page2Error').classList.remove('hidden');
            return;
        }
        state.device.name = dName;
        state.device.type = dType;
        state.device.class = dClass;
    }

    // Hide all pages
    document.querySelectorAll('.page-section').forEach(section => {
        section.classList.remove('active');
    });

    // Show target page (small delay for exit animation)
    setTimeout(() => {
        const target = document.getElementById(`page-${pageNumber}`);
        if(target) {
            target.classList.add('active');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, 250);
}

// Calculation & Result Logic
function calculateAndShowResult() {
    // Get inputs
    const power = parseFloat(document.getElementById('btPower').value);
    const usage = parseFloat(document.getElementById('avgUsage').value);
    const distance = parseFloat(document.getElementById('distance').value);
    const battery = document.getElementById('batteryLife').value; // Optional

    if(isNaN(power) || isNaN(usage) || isNaN(distance)) {
        document.getElementById('page3Error').classList.remove('hidden');
        return;
    }

    state.tech.power = power;
    state.tech.usage = usage;
    state.tech.distance = distance;
    state.tech.battery = battery;

    // FORMULA: Score = (Power * Usage) / (Distance + 1)
    const rawScore = (power * usage) / (distance + 1);
    state.score = parseFloat(rawScore.toFixed(2));

    // Update UI on Page 4
    document.getElementById('resultUserName').innerText = state.userName;
    document.getElementById('resultDeviceName').innerText = state.device.name;
    document.getElementById('scoreValue').innerText = state.score;

    // Hide AI tip container if previously shown
    document.getElementById('aiTipContainer').classList.add('hidden');
    document.getElementById('generateTipBtn').classList.remove('hidden');

    // Hide AI Alts container
    document.getElementById('aiAltsContainer').classList.add('hidden');
    document.getElementById('findAltsBtn').classList.remove('hidden');

    updateMeterVisuals(state.score);
    goToPage(4);
}

function updateMeterVisuals(score) {
    const circle = document.getElementById('meterProgress');
    const label = document.getElementById('scoreLabel');
    const analysisText = document.getElementById('analysisText');
    
    const radius = 120;
    const circumference = 2 * Math.PI * radius; // ~754
    
    const maxVisualScore = 15; 
    const percent = Math.min(score / maxVisualScore, 1);
    const offset = circumference - (percent * circumference);

    setTimeout(() => {
        circle.style.strokeDashoffset = offset;
    }, 500);

    let color = '';
    let status = '';
    let message = '';
    let bgClass = '';
    let textClass = '';

    if (score <= 2) {
        // SAFE
        color = '#4ade80';
        status = 'SAFE';
        bgClass = 'bg-green-100';
        textClass = 'text-green-700';
        message = "Excellent! Your exposure is minimal. This device usage pattern is considered safe for daily routines.";
    } else if (score > 2 && score <= 8) {
        // MID RANGE
        color = '#facc15';
        status = 'MID RANGE';
        bgClass = 'bg-yellow-100';
        textClass = 'text-yellow-700';
        message = "Moderate exposure detected. Consider reducing usage duration or increasing distance slightly.";
    } else {
        // HARMFUL
        color = '#ef4444';
        status = 'HARMFUL';
        bgClass = 'bg-red-100';
        textClass = 'text-red-700';
        message = "High exposure alert. We recommend significantly reducing daily usage or switching to a lower power class device.";
    }

    state.exposureStatus = status;

    circle.style.stroke = color;
    label.innerText = status;
    label.className = `text-lg font-bold px-4 py-1 rounded-full ${bgClass} ${textClass} uppercase tracking-wide`;
    analysisText.innerText = message;
}

// Add event listeners to remove errors on input
document.querySelectorAll('input, select').forEach(el => {
    el.addEventListener('input', () => {
        document.querySelectorAll('p[id$="Error"]').forEach(err => err.classList.add('hidden'));
    });
});

/* --- AI Feature 1: Personalized Health Tip --- */
async function generateAIHealthTip() {
    const btn = document.getElementById('generateTipBtn');
    const container = document.getElementById('aiTipContainer');
    const content = document.getElementById('aiTipContent');

    // Show loading state
    btn.innerHTML = '<div class="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div> Generating...';
    btn.disabled = true;

    const systemPrompt = "You are a health and technology expert. Given a Bluetooth device, usage time, and exposure score, provide a specific, friendly 2-sentence tip to reduce exposure. Be practical.";
    const userPrompt = `Device: ${state.device.name} (${state.device.type}). Daily Usage: ${state.tech.usage} hours. Distance: ${state.tech.distance}cm. Exposure Score: ${state.score} (${state.exposureStatus}).`;

    try {
        const response = await callGemini(systemPrompt, userPrompt);
        
        content.innerHTML = marked.parse(response);
        container.classList.remove('hidden');
        btn.classList.add('hidden'); // Hide button after success
    } catch (error) {
        console.error(error);
        btn.innerHTML = '⚠️ Error. Try Again';
        btn.disabled = false;
    }
}

/* --- AI Feature 3: Auto-fill Device Specs --- */
async function autoFillDeviceSpecs() {
    const deviceName = document.getElementById('deviceName').value.trim();
    if (!deviceName) {
        const msg = document.getElementById('autoFillMsg');
        msg.innerText = "Please type a device name first.";
        msg.className = "text-xs mt-2 ml-1 text-red-500 block";
        return;
    }

    const btn = document.getElementById('autoFillBtn');
    const msg = document.getElementById('autoFillMsg');
    
    btn.innerHTML = '<div class="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>';
    btn.disabled = true;
    msg.classList.add('hidden');

    const systemPrompt = `You are a technical device database. User provides a Bluetooth device name. Return ONLY a raw JSON object (no markdown, no quotes around the JSON block) with these exact keys:
    "type": String ("Headphones", "Earbuds", "Smartwatch", "Speaker", or "Other"),
    "class": String ("1", "2", or "3". Most earbuds are "2"),
    "power": Number (Typical Bluetooth power in dBm, e.g., 4. Return as integer),
    "battery": Number (Typical battery life in hours)`;

    try {
        const responseText = await callGemini(systemPrompt, deviceName);
        const cleanJson = responseText.replace(/```json/gi, '').replace(/```/gi, '').trim();
        const data = JSON.parse(cleanJson);
        
        // Fill Page 2
        const typeSelect = document.getElementById('deviceType');
        if (Array.from(typeSelect.options).some(opt => opt.value === data.type)) {
            typeSelect.value = data.type;
        } else {
            typeSelect.value = "Other";
        }
        
        const classSelect = document.getElementById('btClass');
        if (['1', '2', '3'].includes(String(data.class))) {
            classSelect.value = String(data.class);
        }

        // Fill Page 3 (Don't navigate there yet, just pre-fill)
        if(data.power !== undefined) document.getElementById('btPower').value = data.power;
        if(data.battery !== undefined) document.getElementById('batteryLife').value = data.battery;
        
        // Set default distance estimate based on type
        const distanceEl = document.getElementById('distance');
        if (!distanceEl.value) {
            if(data.type === 'Earbuds' || data.type === 'Headphones') distanceEl.value = 0.5;
            else if(data.type === 'Smartwatch') distanceEl.value = 0;
            else if(data.type === 'Speaker') distanceEl.value = 100;
        }

        msg.innerText = "✨ Specs auto-filled successfully!";
        msg.className = "text-xs mt-2 ml-1 text-green-600 block";
    } catch (e) {
        console.error("Auto-fill failed:", e);
        msg.innerText = "⚠️ Could not auto-detect specs. Please fill manually.";
        msg.className = "text-xs mt-2 ml-1 text-orange-500 block";
    } finally {
        btn.innerHTML = '✨ Auto-fill';
        btn.disabled = false;
    }
}

/* --- AI Feature 4: Eco Alternatives --- */
async function findEcoAlternatives() {
    const btn = document.getElementById('findAltsBtn');
    const container = document.getElementById('aiAltsContainer');
    const content = document.getElementById('aiAltsContent');

    btn.innerHTML = '<div class="w-4 h-4 border-2 border-teal-600 border-t-transparent rounded-full animate-spin"></div> Searching...';
    btn.disabled = true;

    const systemPrompt = "You are an expert in low-EMF and sustainable tech. The user wants to reduce Bluetooth radiation exposure. Suggest 2 specific real-world alternative devices or practical usage habits that emit less radiation than their current setup. Keep it concise, practical, and use markdown bullet points. Do not include a lengthy introduction.";
    const userPrompt = `Current Device: ${state.device.name} (${state.device.type}, Class ${state.device.class}). Distance from body: ${state.tech.distance}cm. Usage: ${state.tech.usage} hours/day. Exposure Status: ${state.exposureStatus}.`;

    try {
        const response = await callGemini(systemPrompt, userPrompt);
        content.innerHTML = marked.parse(response);
        container.classList.remove('hidden');
        btn.classList.add('hidden');
    } catch (error) {
        console.error(error);
        btn.innerHTML = '⚠️ Error. Try Again';
        btn.disabled = false;
    }
}

/* --- AI Feature 2: Chatbot --- */
function toggleChat() {
    const modal = document.getElementById('chatModal');
    
    if (modal.classList.contains('open')) {
        // Closing
        modal.classList.remove('open');
        document.body.style.overflow = 'auto'; // Re-enable scrolling
    } else {
        // Opening
        modal.classList.add('open');
        if (window.innerWidth < 768) {
           document.body.style.overflow = 'hidden'; // Prevent background scrolling on mobile
        }
        setTimeout(() => document.getElementById('chatInput').focus(), 100);
    }
}

async function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    if (!message) return;

    // Add User Message
    appendMessage('user', message);
    input.value = '';

    // Add Loading Indicator
    const loadingId = appendLoading();

    const systemPrompt = "You are Radianly's AI partner. Answer questions about Bluetooth safety, digital wellness, device radiation, and sustainable tech habits. Keep answers concise (max 3 sentences) and friendly. Use emojis occasionally.";

    try {
        const response = await callGemini(systemPrompt, message);
        removeLoading(loadingId);
        appendMessage('bot', response);
    } catch (error) {
        removeLoading(loadingId);
        appendMessage('bot', "Sorry, I'm having trouble connecting to the health database right now. Please try again.");
    }
}

function appendMessage(role, text) {
    const messagesDiv = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = `chat-bubble ${role}`;
    div.innerHTML = marked.parse(text); // Use marked for markdown formatting
    messagesDiv.appendChild(div);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function appendLoading() {
    const messagesDiv = document.getElementById('chatMessages');
    const id = 'loading-' + Date.now();
    const div = document.createElement('div');
    div.id = id;
    div.className = 'chat-bubble bot';
    div.innerHTML = `<div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div>`;
    messagesDiv.appendChild(div);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
    return id;
}

function removeLoading(id) {
    const el = document.getElementById(id);
    if(el) el.remove();
}

document.getElementById('chatInput').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

/* --- Gemini API Helper --- */
async function callGemini(systemInstruction, userQuery) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    
    const payload = {
        contents: [{ parts: [{ text: userQuery }] }],
        systemInstruction: { parts: [{ text: systemInstruction }] }
    };

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    if (!response.ok) throw new Error('API Error');

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
}