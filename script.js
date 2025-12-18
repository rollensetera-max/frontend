// API Configuration
const API_BASE_URL = 'https://clinic-backend-2-undt.onrender.com/api';
let currentSection = 'dashboard';

// DOM Elements
const navItems = document.querySelectorAll('.nav-item');
const contentSections = document.querySelectorAll('.content-section');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalBody = document.getElementById('modalBody');
const modalSubmit = document.getElementById('modalSubmit');
const closeModalButtons = document.querySelectorAll('.close-modal');
const currentDateElement = document.getElementById('currentDate');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    // Set current date
    updateCurrentDate();
    
    // Setup navigation
    setupNavigation();
    
    // Setup modal
    setupModal();
    
    // Setup buttons
    setupButtons();
    
    // Load initial data
    checkAPIStatus();
    loadDashboardData();
    loadPatients();
    loadDoctors();
    loadAppointments();
    
    // Setup event listeners for search
    setupSearch();
    
    // Setup appointment filters
    setupAppointmentFilters();
});

// Update current date
function updateCurrentDate() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    currentDateElement.textContent = now.toLocaleDateString('en-US', options);
}

// Navigation setup
function setupNavigation() {
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const section = this.dataset.section;
            
            // Update active nav item
            navItems.forEach(nav => nav.classList.remove('active'));
            this.classList.add('active');
            
            // Show corresponding section
            contentSections.forEach(section => section.classList.remove('active'));
            document.getElementById(section).classList.add('active');
            
            currentSection = section;
            
            // Load section data if needed
            if (section === 'patients') {
                loadPatients();
            } else if (section === 'doctors') {
                loadDoctors();
            } else if (section === 'appointments') {
                loadAppointments();
            } else if (section === 'dashboard') {
                loadDashboardData();
            }
        });
    });
}

// Modal setup
function setupModal() {
    closeModalButtons.forEach(button => {
        button.addEventListener('click', () => {
            modal.classList.remove('active');
        });
    });
    
    // Close modal when clicking outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
}

// Button setup
function setupButtons() {
    // Add Patient Button
    document.getElementById('addPatientBtn').addEventListener('click', () => {
        showPatientForm();
    });
    
    // Add Doctor Button
    document.getElementById('addDoctorBtn').addEventListener('click', () => {
        showDoctorForm();
    });
    
    // Add Appointment Button
    document.getElementById('addAppointmentBtn').addEventListener('click', () => {
        showAppointmentForm();
    });
}

// Setup search functionality
function setupSearch() {
    // Patient search
    document.getElementById('patientSearch').addEventListener('input', function(e) {
        filterPatients(e.target.value);
    });
    
    // Doctor search
    document.getElementById('doctorSearch').addEventListener('input', function(e) {
        filterDoctors(e.target.value);
    });
}

// Setup appointment filters
function setupAppointmentFilters() {
    document.getElementById('appointmentFilter').addEventListener('change', function() {
        filterAppointments();
    });
    
    document.getElementById('startDate').addEventListener('change', filterAppointments);
    document.getElementById('endDate').addEventListener('change', filterAppointments);
}

// API Status Check
async function checkAPIStatus() {
    const statusIndicator = document.getElementById('apiStatus');
    const statusDot = statusIndicator.querySelector('.status-dot');
    const statusText = statusIndicator.querySelector('span');
    
    try {
        const response = await fetch(`${API_BASE_URL}/patients`);
        if (response.ok) {
            statusDot.classList.add('connected');
            statusText.textContent = 'API Status: Connected';
        } else {
            throw new Error('API not responding');
        }
    } catch (error) {
        statusDot.style.backgroundColor = '#f44336';
        statusText.textContent = 'API Status: Disconnected';
        showNotification('Cannot connect to API. Make sure the server is running.', 'error');
    }
}

// Dashboard Data
async function loadDashboardData() {
    try {
        // Load counts
        const [patients, doctors, appointments] = await Promise.all([
            fetchData('/patients'),
            fetchData('/doctors'),
            fetchData('/appointments')
        ]);
        
        document.getElementById('patientCount').textContent = patients.length;
        document.getElementById('doctorCount').textContent = doctors.length;
        document.getElementById('appointmentCount').textContent = appointments.length;
        
        // Calculate today's appointments
        const today = new Date().toISOString().split('T')[0];
        const todayAppointments = appointments.filter(apt => {
            const aptDate = new Date(apt.startAt).toISOString().split('T')[0];
            return aptDate === today;
        });
        
        document.getElementById('todayAppointments').textContent = todayAppointments.length;
        
        // Load recent activity
        loadRecentActivity(appointments);
        
        // Load upcoming appointments
        loadUpcomingAppointments(appointments);
        
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

// Recent Activity
function loadRecentActivity(appointments) {
    const activityList = document.getElementById('activityList');
    
    // Sort appointments by date (newest first)
    const sortedAppointments = [...appointments].sort((a, b) => 
        new Date(b.startAt) - new Date(a.startAt)
    ).slice(0, 5);
    
    if (sortedAppointments.length === 0) {
        activityList.innerHTML = '<div class="activity-item">No recent activity</div>';
        return;
    }
    
    activityList.innerHTML = sortedAppointments.map(apt => {
        const patientName = apt.patientId?.name || 'Unknown Patient';
        const doctorName = apt.doctorId?.name || 'Unknown Doctor';
        const date = new Date(apt.startAt).toLocaleDateString();
        const time = new Date(apt.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        return `
            <div class="activity-item">
                <i class="fas fa-circle activity-dot"></i>
                <span>Appointment for <strong>${patientName}</strong> with Dr. ${doctorName} on ${date} at ${time}</span>
            </div>
        `;
    }).join('');
}

// Upcoming Appointments
function loadUpcomingAppointments(appointments) {
    const upcomingList = document.getElementById('upcomingAppointments');
    const now = new Date();
    
    // Filter upcoming appointments (next 7 days)
    const upcoming = appointments.filter(apt => {
        const aptDate = new Date(apt.startAt);
        const daysDiff = (aptDate - now) / (1000 * 60 * 60 * 24);
        return daysDiff >= 0 && daysDiff <= 7;
    }).slice(0, 5);
    
    if (upcoming.length === 0) {
        upcomingList.innerHTML = '<div class="appointment-item">No upcoming appointments</div>';
        return;
    }
    
    upcomingList.innerHTML = upcoming.map(apt => {
        const patientName = apt.patientId?.name || 'Unknown Patient';
        const doctorName = apt.doctorId?.name || 'Unknown Doctor';
        const date = new Date(apt.startAt).toLocaleDateString();
        const time = new Date(apt.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        return `
            <div class="appointment-item">
                <div><strong>${patientName}</strong> with Dr. ${doctorName}</div>
                <div>${date} at ${time}</div>
                <div class="notes">${apt.notes || 'No notes'}</div>
            </div>
        `;
    }).join('');
}

// Patients Management
async function loadPatients() {
    try {
        const patients = await fetchData('/patients');
        renderPatientsTable(patients);
    } catch (error) {
        console.error('Error loading patients:', error);
        showNotification('Error loading patients', 'error');
    }
}

function renderPatientsTable(patients) {
    const tableBody = document.getElementById('patientsTable');
    
    if (patients.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="loading">No patients found</td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = patients.map(patient => {
        const birthDate = patient.birthDate ? 
            new Date(patient.birthDate).toLocaleDateString() : 'N/A';
        
        return `
            <tr data-id="${patient._id}">
                <td>${patient.name || 'N/A'}</td>
                <td>${birthDate}</td>
                <td>${patient.email || 'N/A'}</td>
                <td>${patient.phone || 'N/A'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-warning edit-patient" data-id="${patient._id}">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-sm btn-danger delete-patient" data-id="${patient._id}">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    // Add event listeners to action buttons
    document.querySelectorAll('.edit-patient').forEach(button => {
        button.addEventListener('click', (e) => {
            const patientId = e.target.closest('button').dataset.id;
            showPatientForm(patientId);
        });
    });
    
    document.querySelectorAll('.delete-patient').forEach(button => {
        button.addEventListener('click', (e) => {
            const patientId = e.target.closest('button').dataset.id;
            deletePatient(patientId);
        });
    });
}

function filterPatients(searchTerm) {
    const rows = document.querySelectorAll('#patientsTable tr');
    searchTerm = searchTerm.toLowerCase();
    
    rows.forEach(row => {
        if (row.cells.length < 5) return;
        
        const name = row.cells[0].textContent.toLowerCase();
        const email = row.cells[2].textContent.toLowerCase();
        
        if (name.includes(searchTerm) || email.includes(searchTerm)) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

// Doctors Management
async function loadDoctors() {
    try {
        const doctors = await fetchData('/doctors');
        renderDoctorsTable(doctors);
    } catch (error) {
        console.error('Error loading doctors:', error);
        showNotification('Error loading doctors', 'error');
    }
}

function renderDoctorsTable(doctors) {
    const tableBody = document.getElementById('doctorsTable');
    
    if (doctors.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="3" class="loading">No doctors found</td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = doctors.map(doctor => {
        return `
            <tr data-id="${doctor._id}">
                <td>${doctor.name || 'N/A'}</td>
                <td>${doctor.specialty || 'N/A'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-warning edit-doctor" data-id="${doctor._id}">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-sm btn-danger delete-doctor" data-id="${doctor._id}">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    // Add event listeners
    document.querySelectorAll('.edit-doctor').forEach(button => {
        button.addEventListener('click', (e) => {
            const doctorId = e.target.closest('button').dataset.id;
            showDoctorForm(doctorId);
        });
    });
    
    document.querySelectorAll('.delete-doctor').forEach(button => {
        button.addEventListener('click', (e) => {
            const doctorId = e.target.closest('button').dataset.id;
            deleteDoctor(doctorId);
        });
    });
}

function filterDoctors(searchTerm) {
    const rows = document.querySelectorAll('#doctorsTable tr');
    searchTerm = searchTerm.toLowerCase();
    
    rows.forEach(row => {
        if (row.cells.length < 3) return;
        
        const name = row.cells[0].textContent.toLowerCase();
        const specialty = row.cells[1].textContent.toLowerCase();
        
        if (name.includes(searchTerm) || specialty.includes(searchTerm)) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

// Appointments Management
async function loadAppointments() {
    try {
        const appointments = await fetchData('/appointments');
        renderAppointmentsTable(appointments);
    } catch (error) {
        console.error('Error loading appointments:', error);
        showNotification('Error loading appointments', 'error');
    }
}

function renderAppointmentsTable(appointments) {
    const tableBody = document.getElementById('appointmentsTable');
    
    if (appointments.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="loading">No appointments found</td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = appointments.map(appointment => {
        const patientName = appointment.patientId?.name || 'Unknown Patient';
        const doctorName = appointment.doctorId?.name || 'Unknown Doctor';
        const startAt = new Date(appointment.startAt);
        const endAt = new Date(appointment.endAt);
        
        const dateTime = startAt.toLocaleDateString() + ' ' + 
                        startAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        const duration = Math.round((endAt - startAt) / (1000 * 60)) + ' min';
        
        return `
            <tr data-id="${appointment._id}">
                <td>${patientName}</td>
                <td>Dr. ${doctorName}</td>
                <td>${dateTime}</td>
                <td>${duration}</td>
                <td>${appointment.notes || 'No notes'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-warning edit-appointment" data-id="${appointment._id}">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-sm btn-danger delete-appointment" data-id="${appointment._id}">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    // Add event listeners
    document.querySelectorAll('.edit-appointment').forEach(button => {
        button.addEventListener('click', (e) => {
            const appointmentId = e.target.closest('button').dataset.id;
            showAppointmentForm(appointmentId);
        });
    });
    
    document.querySelectorAll('.delete-appointment').forEach(button => {
        button.addEventListener('click', (e) => {
            const appointmentId = e.target.closest('button').dataset.id;
            deleteAppointment(appointmentId);
        });
    });
}

function filterAppointments() {
    const filterType = document.getElementById('appointmentFilter').value;
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    // This is a simplified filter - in a real app, you'd fetch filtered data from the API
    // For now, we'll just show all appointments
    loadAppointments();
}

// Modal Forms
async function showPatientForm(patientId = null) {
    let patient = null;
    let title = 'Add New Patient';
    
    if (patientId) {
        title = 'Edit Patient';
        try {
            patient = await fetchData(`/patients/${patientId}`);
        } catch (error) {
            console.error('Error loading patient:', error);
            showNotification('Error loading patient data', 'error');
            return;
        }
    }
    
    modalTitle.textContent = title;
    
    modalBody.innerHTML = `
        <form id="patientForm">
            <div class="form-group">
                <label for="patientName">Full Name *</label>
                <input type="text" id="patientName" required 
                    value="${patient ? patient.name : ''}">
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label for="patientBirthDate">Birth Date</label>
                    <input type="date" id="patientBirthDate" 
                        value="${patient && patient.birthDate ? patient.birthDate.split('T')[0] : ''}">
                </div>
                
                <div class="form-group">
                    <label for="patientPhone">Phone Number</label>
                    <input type="tel" id="patientPhone" 
                        value="${patient ? patient.phone : ''}">
                </div>
            </div>
            
            <div class="form-group">
                <label for="patientEmail">Email Address</label>
                <input type="email" id="patientEmail" 
                    value="${patient ? patient.email : ''}">
            </div>
        </form>
    `;
    
    modalSubmit.onclick = () => {
        submitPatientForm(patientId);
    };
    
    modal.classList.add('active');
}

async function showDoctorForm(doctorId = null) {
    let doctor = null;
    let title = 'Add New Doctor';
    
    if (doctorId) {
        title = 'Edit Doctor';
        try {
            doctor = await fetchData(`/doctors/${doctorId}`);
        } catch (error) {
            console.error('Error loading doctor:', error);
            showNotification('Error loading doctor data', 'error');
            return;
        }
    }
    
    modalTitle.textContent = title;
    
    modalBody.innerHTML = `
        <form id="doctorForm">
            <div class="form-group">
                <label for="doctorName">Full Name *</label>
                <input type="text" id="doctorName" required 
                    value="${doctor ? doctor.name : ''}">
            </div>
            
            <div class="form-group">
                <label for="doctorSpecialty">Specialty *</label>
                <input type="text" id="doctorSpecialty" required 
                    value="${doctor ? doctor.specialty : ''}" 
                    placeholder="e.g., Cardiology, Pediatrics, etc.">
            </div>
        </form>
    `;
    
    modalSubmit.onclick = () => {
        submitDoctorForm(doctorId);
    };
    
    modal.classList.add('active');
}

async function showAppointmentForm(appointmentId = null) {
    let appointment = null;
    let title = 'Schedule New Appointment';
    
    if (appointmentId) {
        title = 'Edit Appointment';
        try {
            appointment = await fetchData(`/appointments/${appointmentId}`);
        } catch (error) {
            console.error('Error loading appointment:', error);
            showNotification('Error loading appointment data', 'error');
            return;
        }
    }
    
    // Fetch patients and doctors for dropdowns
    let patients = [];
    let doctors = [];
    
    try {
        [patients, doctors] = await Promise.all([
            fetchData('/patients'),
            fetchData('/doctors')
        ]);
    } catch (error) {
        console.error('Error loading form data:', error);
        showNotification('Error loading form data', 'error');
        return;
    }
    
    modalTitle.textContent = title;
    
    const patientOptions = patients.map(p => 
        `<option value="${p._id}" ${appointment && appointment.patientId === p._id ? 'selected' : ''}>
            ${p.name} (${p.email || 'No email'})
        </option>`
    ).join('');
    
    const doctorOptions = doctors.map(d => 
        `<option value="${d._id}" ${appointment && appointment.doctorId === d._id ? 'selected' : ''}>
            Dr. ${d.name} - ${d.specialty}
        </option>`
    ).join('');
    
    const startAt = appointment ? new Date(appointment.startAt).toISOString().slice(0, 16) : '';
    const endAt = appointment ? new Date(appointment.endAt).toISOString().slice(0, 16) : '';
    
    modalBody.innerHTML = `
        <form id="appointmentForm">
            <div class="form-row">
                <div class="form-group">
                    <label for="appointmentPatient">Patient *</label>
                    <select id="appointmentPatient" required>
                        <option value="">Select a patient</option>
                        ${patientOptions}
                    </select>
                </div>
                
                <div class="form-group">
                    <label for="appointmentDoctor">Doctor *</label>
                    <select id="appointmentDoctor" required>
                        <option value="">Select a doctor</option>
                        ${doctorOptions}
                    </select>
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label for="appointmentStart">Start Date & Time *</label>
                    <input type="datetime-local" id="appointmentStart" required 
                        value="${startAt}">
                </div>
                
                <div class="form-group">
                    <label for="appointmentEnd">End Date & Time *</label>
                    <input type="datetime-local" id="appointmentEnd" required 
                        value="${endAt}">
                </div>
            </div>
            
            <div class="form-group">
                <label for="appointmentNotes">Notes</label>
                <textarea id="appointmentNotes" rows="3">${appointment ? appointment.notes : ''}</textarea>
            </div>
        </form>
    `;
    
    modalSubmit.onclick = () => {
        submitAppointmentForm(appointmentId);
    };
    
    modal.classList.add('active');
}

// Form Submission Functions
async function submitPatientForm(patientId = null) {
    const patientData = {
        name: document.getElementById('patientName').value,
        birthDate: document.getElementById('patientBirthDate').value || null,
        email: document.getElementById('patientEmail').value || null,
        phone: document.getElementById('patientPhone').value || null
    };
    
    try {
        if (patientId) {
            // Update existing patient
            await updateData(`/patients/${patientId}`, patientData);
            showNotification('Patient updated successfully', 'success');
        } else {
            // Create new patient
            await postData('/patients', patientData);
            showNotification('Patient created successfully', 'success');
        }
        
        modal.classList.remove('active');
        loadPatients();
        loadDashboardData(); // Update dashboard stats
    } catch (error) {
        console.error('Error saving patient:', error);
        showNotification('Error saving patient', 'error');
    }
}

async function submitDoctorForm(doctorId = null) {
    const doctorData = {
        name: document.getElementById('doctorName').value,
        specialty: document.getElementById('doctorSpecialty').value
    };
    
    try {
        if (doctorId) {
            await updateData(`/doctors/${doctorId}`, doctorData);
            showNotification('Doctor updated successfully', 'success');
        } else {
            await postData('/doctors', doctorData);
            showNotification('Doctor created successfully', 'success');
        }
        
        modal.classList.remove('active');
        loadDoctors();
        loadDashboardData();
    } catch (error) {
        console.error('Error saving doctor:', error);
        showNotification('Error saving doctor', 'error');
    }
}

async function submitAppointmentForm(appointmentId = null) {
    const appointmentData = {
        patientId: document.getElementById('appointmentPatient').value,
        doctorId: document.getElementById('appointmentDoctor').value,
        startAt: document.getElementById('appointmentStart').value,
        endAt: document.getElementById('appointmentEnd').value,
        notes: document.getElementById('appointmentNotes').value || null
    };
    
    try {
        if (appointmentId) {
            await updateData(`/appointments/${appointmentId}`, appointmentData);
            showNotification('Appointment updated successfully', 'success');
        } else {
            await postData('/appointments', appointmentData);
            showNotification('Appointment created successfully', 'success');
        }
        
        modal.classList.remove('active');
        loadAppointments();
        loadDashboardData();
    } catch (error) {
        console.error('Error saving appointment:', error);
        showNotification('Error saving appointment', 'error');
    }
}

// Delete Functions
async function deletePatient(patientId) {
    if (!confirm('Are you sure you want to delete this patient?')) return;
    
    try {
        await deleteData(`/patients/${patientId}`);
        showNotification('Patient deleted successfully', 'success');
        loadPatients();
        loadDashboardData();
    } catch (error) {
        console.error('Error deleting patient:', error);
        showNotification('Error deleting patient', 'error');
    }
}

async function deleteDoctor(doctorId) {
    if (!confirm('Are you sure you want to delete this doctor?')) return;
    
    try {
        await deleteData(`/doctors/${doctorId}`);
        showNotification('Doctor deleted successfully', 'success');
        loadDoctors();
        loadDashboardData();
    } catch (error) {
        console.error('Error deleting doctor:', error);
        showNotification('Error deleting doctor', 'error');
    }
}

async function deleteAppointment(appointmentId) {
    if (!confirm('Are you sure you want to delete this appointment?')) return;
    
    try {
        await deleteData(`/appointments/${appointmentId}`);
        showNotification('Appointment deleted successfully', 'success');
        loadAppointments();
        loadDashboardData();
    } catch (error) {
        console.error('Error deleting appointment:', error);
        showNotification('Error deleting appointment', 'error');
    }
}

// API Helper Functions
async function fetchData(endpoint) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`);
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
}

async function postData(endpoint, data) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    });
    
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
}

async function updateData(endpoint, data) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    });
    
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
}

async function deleteData(endpoint) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'DELETE'
    });
    
    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
}

// Notification System
function showNotification(message, type = 'info') {
    // Remove existing notification
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 
                          type === 'error' ? 'fa-exclamation-circle' : 
                          'fa-info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close">&times;</button>
    `;
    
    document.body.appendChild(notification);
    
    // Add styles dynamically
    if (!document.querySelector('#notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 1rem 1.5rem;
                border-radius: 8px;
                color: white;
                display: flex;
                align-items: center;
                justify-content: space-between;
                min-width: 300px;
                max-width: 400px;
                box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15);
                z-index: 10000;
                animation: slideIn 0.3s ease;
            }
            
            .notification-success {
                background-color: var(--success-color);
            }
            
            .notification-error {
                background-color: var(--danger-color);
            }
            
            .notification-info {
                background-color: var(--primary-color);
            }
            
            .notification-content {
                display: flex;
                align-items: center;
                gap: 0.75rem;
            }
            
            .notification-close {
                background: none;
                border: none;
                color: white;
                font-size: 1.2rem;
                cursor: pointer;
                padding: 0;
                margin-left: 1rem;
            }
            
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
    
    // Close button
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => notification.remove(), 300);
    });
    
    // Add slideOut animation
    if (!document.querySelector('#slideOut-animation')) {
        const slideOutStyle = document.createElement('style');
        slideOutStyle.id = 'slideOut-animation';
        slideOutStyle.textContent = `
            @keyframes slideOut {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(slideOutStyle);
    }
}