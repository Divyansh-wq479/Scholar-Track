// --- 1. STATE & DEFAULT DATA ---
let currentUserEmail = null;
let seconds = 0, timer = null, mode = "stopwatch", isLoginMode = true;

// Define your 5 subjects
const myFiveSubjects = ["Mathematics", "Physics", "Chemistry", "English", "Computer Science"];
let currentSubject = myFiveSubjects[0]; // Defaults to the first subject

// Define your weekly schedule!
const weeklyTimetable = {
    "Monday": ["Mathematics", "Physics", "English"],
    "Tuesday": ["Chemistry", "Computer Science", "Mathematics"],
    "Wednesday": ["Physics", "English", "Chemistry"],
    "Thursday": ["Computer Science", "Mathematics", "Physics"],
    "Friday": ["Chemistry", "English", "Computer Science"],
    "Saturday": ["Mathematics"], 
    "Sunday": [] // Empty array means no classes!
};

function getEmptyData() {
    let newData = { 
        subjects: {}, notes: {}, tasks: {}, attendance: {},
        streak: 0, lastActive: null, weeklyLogs: [0,0,0,0,0,0,0] 
    };
    
    // Auto-create the 5 subjects
    myFiveSubjects.forEach(sub => {
        newData.subjects[sub] = 0;
        newData.notes[sub] = "";
        newData.tasks[sub] = [];
        newData.attendance[sub] = { present: 0, absent: 0 };
    });
    
    return newData;
}
let data = getEmptyData();

// --- 2. LOCAL OFFLINE AUTHENTICATION ---
window.onload = () => {
    const session = localStorage.getItem('scholarSession');
    if (session) {
        let accounts = JSON.parse(localStorage.getItem('scholarAccounts')) || {};
        if (accounts[session]) loginSuccess(session, accounts[session].data);
    }
};

window.handleAuth = function() {
    const e = document.getElementById('emailInput').value.trim();
    const p = document.getElementById('passInput').value.trim();
    if(!e || p.length < 6) return alert("Enter valid email and 6+ char password.");
    
    let accounts = JSON.parse(localStorage.getItem('scholarAccounts')) || {};

    if (isLoginMode) {
        if (accounts[e] && accounts[e].password === p) {
            loginSuccess(e, accounts[e].data);
        } else {
            alert("Invalid email or wrong password!");
        }
    } else {
        if (accounts[e]) {
            alert("This email already has an account! Please Sign In.");
        } else {
            accounts[e] = { password: p, data: getEmptyData() };
            localStorage.setItem('scholarAccounts', JSON.stringify(accounts));
            loginSuccess(e, accounts[e].data);
        }
    }
};

function loginSuccess(email, userData) {
    currentUserEmail = email;
    data = userData;
    localStorage.setItem('scholarSession', email);
    
    const ov = document.getElementById('authOverlay');
    ov.style.opacity = '0';
    setTimeout(() => ov.style.display = 'none', 500);
    refreshAll();
}

window.toggleAuthMode = function() {
    isLoginMode = !isLoginMode;
    document.getElementById('authTitle').innerText = isLoginMode ? "Welcome Back" : "Join Us";
    document.getElementById('primaryAuthBtn').innerHTML = isLoginMode ? 'Sign In <i class="fas fa-arrow-right"></i>' : 'Sign Up <i class="fas fa-user-plus"></i>';
    document.getElementById('toggleLink').innerText = isLoginMode ? "Create Account" : "Sign In";
    document.getElementById('toggleText').innerText = isLoginMode ? "New here?" : "Already have an account?";
};

window.logout = function() { 
    localStorage.removeItem('scholarSession'); 
    location.reload(); 
};

// --- 3. DATA SAVING ---
function saveData() {
    if (!currentUserEmail) return;
    let accounts = JSON.parse(localStorage.getItem('scholarAccounts')) || {};
    accounts[currentUserEmail].data = data;
    localStorage.setItem('scholarAccounts', JSON.stringify(accounts));
}

function refreshAll() {
    renderSubjects(); renderTasks(); updateUI(); updateAttendanceUI();
    document.getElementById('currentSubjectTitle').innerText = `Subject: ${currentSubject}`;
    document.getElementById('subjectNotes').value = data.notes[currentSubject] || "";
    document.getElementById('streakCount').innerText = data.streak || 0;
    
    // Clear PDF when switching subjects
    document.getElementById('pdfUploader').value = "";
    document.getElementById('pdfFrame').style.display = "none";
}

// --- 4. TIMER ---
window.setMode = function(m) {
    mode = m; stopTimer();
    seconds = (mode === 'pomodoro') ? 1500 : 0;
    document.getElementById('modeStopwatch').classList.toggle('active-mode', mode === 'stopwatch');
    document.getElementById('modePomo').classList.toggle('active-mode', mode === 'pomodoro');
    updateTimerDisplay();
};

window.startTimer = function() {
    if (timer) return;
    timer = setInterval(() => {
        mode === 'pomodoro' ? seconds-- : seconds++;
        if (seconds <= 0 && mode === 'pomodoro') { stopTimer(); alert("Focus complete!"); }
        updateTimerDisplay();
    }, 1000);
};

window.stopTimer = function() {
    if (!timer) return;
    clearInterval(timer); timer = null;
    if (mode === 'stopwatch') data.subjects[currentSubject] = (data.subjects[currentSubject] || 0) + seconds;
    seconds = (mode === 'pomodoro') ? 1500 : 0;
    saveData(); updateUI();
};

function updateTimerDisplay() {
    let h = Math.floor(seconds/3600), m = Math.floor((seconds%3600)/60), s = seconds%60;
    document.getElementById('timer-display').innerText = `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
}

// --- 5. SUBJECTS & TASKS ---
function renderSubjects() {
    const container = document.getElementById('subjectListContainer');
    container.innerHTML = "";
    Object.keys(data.subjects).forEach(name => {
        const div = document.createElement('div');
        div.className = `nav-item ${currentSubject === name ? 'active' : ''}`;
        div.innerHTML = `<span><i class="fas fa-folder"></i> ${name}</span>`;
        div.onclick = () => { currentSubject = name; refreshAll(); };
        container.appendChild(div);
    });
}

window.addSubject = function() {
    const name = prompt("Enter Subject Name:");
    if (name && !data.subjects[name]) {
        data.subjects[name] = 0; data.notes[name] = ""; data.tasks[name] = [];
        data.attendance[name] = { present: 0, absent: 0 };
        saveData(); renderSubjects(); refreshAll();
    }
};

window.addTask = function() {
    const input = document.getElementById('newTaskInput');
    if (input.value.trim()) {
        if (!data.tasks[currentSubject]) data.tasks[currentSubject] = [];
        data.tasks[currentSubject].push({ text: input.value, done: false });
        input.value = ""; saveData(); renderTasks();
    }
};

window.toggleTask = function(i) {
    data.tasks[currentSubject][i].done = !data.tasks[currentSubject][i].done;
    saveData(); renderTasks();
};

function renderTasks() {
    const list = document.getElementById('taskList');
    list.innerHTML = "";
    (data.tasks[currentSubject] || []).forEach((t, i) => {
        const item = document.createElement('div');
        item.className = `task-item ${t.done ? 'done' : ''}`;
        item.innerHTML = `<input type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTask(${i})"> <span>${t.text}</span>`;
        list.appendChild(item);
    });
}

// --- 6. SMART TIMETABLE ATTENDANCE ---
window.markAttendanceSpecific = function(subjectName, status) {
    if (!data.attendance[subjectName]) data.attendance[subjectName] = { present: 0, absent: 0 };
    
    if (status === 'present') data.attendance[subjectName].present++;
    if (status === 'absent') data.attendance[subjectName].absent++;
    
    saveData(); 
    updateAttendanceUI();
};

function updateAttendanceUI() {
    const container = document.getElementById('allAttendanceList');
    const header = document.getElementById('attendanceHeader');
    if (!container || !header) return;
    container.innerHTML = "";

    // Figure out what day of the week it is
    const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const today = daysOfWeek[new Date().getDay()];
    
    // Update the title
    header.innerHTML = `<i class="fas fa-calendar-day"></i> Today's Classes (${today})`;

    // Get today's subjects
    const todaysSubjects = weeklyTimetable[today] || [];

    // If it's a day off
    if (todaysSubjects.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 30px 10px; color: var(--text-secondary); background: var(--bg-main); border-radius: 10px; border: 1px dashed var(--border-color);">
                <i class="fas fa-mug-hot" style="font-size: 2rem; margin-bottom: 10px; color: var(--primary);"></i>
                <p style="font-weight: bold;">No classes today!</p>
                <p style="font-size: 0.85rem;">Enjoy your day off or catch up on homework.</p>
            </div>
        `;
        return;
    }

    // Loop through TODAY'S subjects
    todaysSubjects.forEach(sub => {
        const att = data.attendance[sub] || { present: 0, absent: 0 };
        const total = att.present + att.absent;
        const percent = total === 0 ? 0 : Math.round((att.present / total) * 100);
        const color = percent >= 75 ? "var(--secondary)" : (total > 0 ? "var(--danger)" : "var(--text-primary)");

        let statusText = "";
        let statusColor = "var(--text-secondary)";
        
        if (total === 0) {
            statusText = "No classes recorded yet.";
        } else if (percent < 75) {
            const needed = (3 * att.absent) - att.present;
            statusText = `⚠️ Attend ${needed} more class${needed > 1 ? 'es' : ''} for 75%`;
            statusColor = "var(--danger)";
        } else {
            const canMiss = Math.floor((att.present - (3 * att.absent)) / 3);
            if (canMiss > 0) {
                statusText = `✅ Safe to miss ${canMiss} class${canMiss > 1 ? 'es' : ''}`;
            } else {
                statusText = `✅ On track! Don't miss the next one.`;
            }
            statusColor = "var(--secondary)";
        }

        container.innerHTML += `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: var(--bg-main); border-radius: 10px; border: 1px solid var(--border-color);">
                <div>
                    <strong style="color: var(--text-primary);">${sub}</strong><br>
                    <span style="font-size: 0.8rem; color: var(--text-secondary);">${att.present} Present | ${att.absent} Absent</span><br>
                    <span style="font-size: 0.75rem; color: ${statusColor}; margin-top: 4px; display: inline-block; font-weight: 600;">${statusText}</span>
                </div>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span style="color: ${color}; font-weight: bold; width: 45px; text-align: right;">${percent}%</span>
                    <button onclick="markAttendanceSpecific('${sub}', 'present')" style="width: 30px; height: 30px; background: rgba(16, 185, 129, 0.1); color: var(--secondary); border: 1px solid var(--secondary); border-radius: 6px; cursor: pointer;"><i class="fas fa-check"></i></button>
                    <button onclick="markAttendanceSpecific('${sub}', 'absent')" style="width: 30px; height: 30px; background: rgba(239, 68, 68, 0.1); color: var(--danger); border: 1px solid var(--danger); border-radius: 6px; cursor: pointer;"><i class="fas fa-times"></i></button>
                </div>
            </div>
        `;
    });
}

// --- 7. UI ---
function updateUI() {
    let totalSec = Object.values(data.subjects).reduce((a, b) => a + b, 0);
    let percent = Math.min((totalSec / 14400) * 100, 100).toFixed(0);
    document.getElementById('goalBar').style.width = percent + "%";
    document.getElementById('goalPercent').innerText = percent + "%";
}

window.showSection = (sec) => document.getElementById('homeSection').style.display = sec === 'home' ? 'block' : 'none';
window.toggleDarkMode = () => document.body.classList.toggle('dark-mode');

// --- 8. AUTO-SAVE EVENT LISTENER ---
document.getElementById('subjectNotes').addEventListener('input', (e) => {
    data.notes[currentSubject] = e.target.value;
    saveData();
});

// --- 9. PDF HANDLING ---
window.downloadNotesPDF = function() {
    const notesContent = document.getElementById('subjectNotes').value;
    if (!notesContent.trim()) {
        alert("Your notes are empty! Type something before exporting.");
        return;
    }

    const element = document.createElement('div');
    element.style.padding = "30px";
    element.style.fontFamily = "Arial, sans-serif";
    element.style.color = "#1e293b";
    element.innerHTML = `
        <h1 style="color: #6366f1; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">${currentSubject} - Study Notes</h1>
        <p style="white-space: pre-wrap; line-height: 1.6; font-size: 14px;">${notesContent}</p>
        <p style="margin-top: 40px; font-size: 10px; color: #94a3b8; text-align: center;">Exported from Scholar Track Pro</p>
    `;
    
    const opt = {
        margin:       1,
        filename:     `${currentSubject.replace(/\s+/g, '_')}_Notes.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2 },
        jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(element).save();
};

document.getElementById('pdfUploader').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file && file.type === "application/pdf") {
        const fileURL = URL.createObjectURL(file);
        const iframe = document.getElementById('pdfFrame');
        iframe.src = fileURL;
        iframe.style.display = "block";
    } else {
        alert("Please select a valid PDF file.");
    }
});