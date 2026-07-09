// -------------------------------------------------------------
// HOTEL BOOKING MANAGEMENT SYSTEM - CORE JAVASCRIPT
// Handles API calls, dynamic bindings, validation and views.
// -------------------------------------------------------------

const API_BASE_URL = 'http://127.0.0.1:8000';

// Global Event Listeners & Bootstrapping
document.addEventListener('DOMContentLoaded', () => {
    detectDbMode();
    initPageRouter();
});

// Toast System
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) {
        const div = document.createElement('div');
        div.id = 'toast-container';
        div.className = 'toast-container';
        document.body.appendChild(div);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconClass = 'fa-check-circle';
    if (type === 'error') iconClass = 'fa-times-circle';
    if (type === 'warning') iconClass = 'fa-exclamation-triangle';
    if (type === 'info') iconClass = 'fa-info-circle';

    toast.innerHTML = `
        <i class="fas ${iconClass}"></i>
        <div>${message}</div>
    `;
    
    document.getElementById('toast-container').appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(20px)';
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// Database Connection Status Checker
async function detectDbMode() {
    try {
        const response = await fetch(`${API_BASE_URL}/hotels/`);
        const dbMode = response.headers.get('X-Database-Mode');
        updateDbModeBadge(dbMode || 'Offline');
    } catch (e) {
        updateDbModeBadge('Offline');
    }
}

function updateDbModeBadge(mode) {
    const badge = document.getElementById('db-mode-badge');
    if (!badge) return;

    badge.className = 'status-badge';
    
    if (mode === 'MongoDB-Atlas') {
        badge.classList.add('atlas-mode');
        badge.innerHTML = '<span class="status-dot"></span>MongoDB Atlas';
    } else if (mode === 'Mock-JSON') {
        badge.classList.add('mock-mode');
        badge.innerHTML = '<span class="status-dot"></span>Offline JSON Mode';
    } else {
        badge.classList.add('mock-mode');
        badge.innerHTML = '<span class="status-dot"></span>Connection Error';
    }
}

// Page Router & Inits
function initPageRouter() {
    const path = window.location.pathname;
    const filename = path.substring(path.lastIndexOf('/') + 1);

    // Active Navigation Highlight
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (filename === href || (filename === '' && href === 'index.html')) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    if (filename === 'index.html' || filename === '') {
        initHomePage();
    } else if (filename === 'hotels.html') {
        initHotelsPage();
    } else if (filename === 'rooms.html') {
        initRoomsPage();
    } else if (filename === 'booking.html') {
        initBookingPage();
    } else if (filename === 'payment.html') {
        initPaymentPage();
    } else if (filename === 'dashboard.html') {
        initDashboardPage();
    }
}

// ==========================================
// 1. HOME / INDEX PAGE LOGIC
// ==========================================
async function initHomePage() {
    // Populate stats
    try {
        const [hotels, rooms, bookings, payments] = await Promise.all([
            fetch(`${API_BASE_URL}/hotels/`).then(r => r.json()),
            fetch(`${API_BASE_URL}/rooms/`).then(r => r.json()),
            fetch(`${API_BASE_URL}/bookings/`).then(r => r.json()),
            fetch(`${API_BASE_URL}/payments/`).then(r => r.json())
        ]);

        document.getElementById('stat-hotels').innerText = hotels.length || 0;
        document.getElementById('stat-rooms').innerText = rooms.filter(r => r.status === 'Available').length || 0;
        document.getElementById('stat-bookings').innerText = bookings.length || 0;
        
        const totalRev = payments
            .filter(p => p.payment_status === 'Success')
            .reduce((sum, p) => sum + p.amount, 0);
        document.getElementById('stat-revenue').innerText = `₹${totalRev.toLocaleString()}`;

        // Featured Hotels (top 3 rated)
        const featuredContainer = document.getElementById('featured-hotels-list');
        if (featuredContainer) {
            featuredContainer.innerHTML = '';
            const sortedHotels = [...hotels].sort((a, b) => b.rating - a.rating).slice(0, 3);
            
            if (sortedHotels.length === 0) {
                featuredContainer.innerHTML = '<div class="empty-state">No hotels registered yet.</div>';
            }

            sortedHotels.forEach(hotel => {
                const card = document.createElement('div');
                card.className = 'card';
                card.innerHTML = `
                    <div class="card-img-placeholder">
                        <i class="fas fa-hotel"></i>
                        <span class="card-rating-badge"><i class="fas fa-star"></i> ${hotel.rating}</span>
                    </div>
                    <div class="card-content">
                        <h3 class="card-title">${hotel.hotel_name}</h3>
                        <p class="card-location"><i class="fas fa-map-marker-alt"></i> ${hotel.location}, ${hotel.city}</p>
                        <div class="card-meta-list">
                            <div class="card-meta-item"><i class="fas fa-phone"></i> ${hotel.contact}</div>
                            <div class="card-meta-item"><i class="fas fa-envelope"></i> ${hotel.email}</div>
                        </div>
                        <a href="rooms.html?hotel=${encodeURIComponent(hotel.hotel_name)}" class="btn btn-primary mt-4">View Rooms <i class="fas fa-arrow-right btn-icon"></i></a>
                    </div>
                `;
                featuredContainer.appendChild(card);
            });
        }

        // Initialize city dropdown in search form
        const searchCitySelect = document.getElementById('search-city');
        if (searchCitySelect) {
            const cities = [...new Set(hotels.map(h => h.city))];
            cities.forEach(city => {
                const opt = document.createElement('option');
                opt.value = city;
                opt.innerText = city;
                searchCitySelect.appendChild(opt);
            });
        }
        
    } catch (e) {
        console.error('Error fetching home stats:', e);
    }

    // Bind Search Form Submit
    const searchForm = document.getElementById('search-form');
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const city = document.getElementById('search-city').value;
            const rating = document.getElementById('search-rating').value;
            window.location.href = `hotels.html?city=${encodeURIComponent(city)}&rating=${rating}`;
        });
    }
}

// ==========================================
// 2. HOTELS PAGE LOGIC
// ==========================================
async function initHotelsPage() {
    const params = new URLSearchParams(window.location.search);
    const filterCity = params.get('city') || '';
    const filterRating = params.get('rating') || '0';

    const cityInput = document.getElementById('filter-city');
    const ratingInput = document.getElementById('filter-rating');
    const resetBtn = document.getElementById('btn-reset-filters');

    if (cityInput) cityInput.value = filterCity;
    if (ratingInput) ratingInput.value = filterRating;

    async function loadHotels() {
        const hotelList = document.getElementById('hotels-list');
        if (!hotelList) return;
        hotelList.innerHTML = '<div class="empty-state"><div class="spinner"></div></div>';
        
        try {
            const hotels = await fetch(`${API_BASE_URL}/hotels/`).then(r => r.json());
            
            const selectedCity = cityInput ? cityInput.value.toLowerCase() : '';
            const selectedRating = ratingInput ? parseFloat(ratingInput.value) : 0;

            const filtered = hotels.filter(hotel => {
                const matchesCity = selectedCity === '' || hotel.city.toLowerCase().includes(selectedCity);
                const matchesRating = hotel.rating >= selectedRating;
                return matchesCity && matchesRating;
            });

            hotelList.innerHTML = '';
            if (filtered.length === 0) {
                hotelList.innerHTML = '<div class="empty-state"><i class="fas fa-search"></i><p>No hotels match your filters.</p></div>';
                return;
            }

            filtered.forEach(hotel => {
                const card = document.createElement('div');
                card.className = 'card';
                card.innerHTML = `
                    <div class="card-img-placeholder">
                        <i class="fas fa-hotel"></i>
                        <span class="card-rating-badge"><i class="fas fa-star"></i> ${hotel.rating}</span>
                    </div>
                    <div class="card-content">
                        <h3 class="card-title">${hotel.hotel_name}</h3>
                        <p class="card-location"><i class="fas fa-map-marker-alt"></i> ${hotel.location}, ${hotel.city}</p>
                        <div class="card-meta-list">
                            <div class="card-meta-item"><i class="fas fa-phone"></i> ${hotel.contact}</div>
                            <div class="card-meta-item"><i class="fas fa-envelope"></i> ${hotel.email}</div>
                        </div>
                        <a href="rooms.html?hotel=${encodeURIComponent(hotel.hotel_name)}" class="btn btn-primary mt-4">Browse Rooms <i class="fas fa-arrow-right btn-icon"></i></a>
                    </div>
                `;
                hotelList.appendChild(card);
            });

        } catch (e) {
            hotelList.innerHTML = '<div class="empty-state">Failed to load hotels. Please try again.</div>';
        }
    }

    if (cityInput) cityInput.addEventListener('input', loadHotels);
    if (ratingInput) ratingInput.addEventListener('change', loadHotels);
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (cityInput) cityInput.value = '';
            if (ratingInput) ratingInput.value = '0';
            loadHotels();
        });
    }

    loadHotels();
}

// ==========================================
// 3. ROOMS PAGE LOGIC
// ==========================================
async function initRoomsPage() {
    const params = new URLSearchParams(window.location.search);
    const filterHotel = params.get('hotel') || '';

    const hotelFilterSelect = document.getElementById('filter-hotel');
    const typeFilterSelect = document.getElementById('filter-type');
    const capacityFilterSelect = document.getElementById('filter-capacity');
    
    // Load hotels first to populate hotel selector
    try {
        const hotels = await fetch(`${API_BASE_URL}/hotels/`).then(r => r.json());
        if (hotelFilterSelect) {
            hotelFilterSelect.innerHTML = '<option value="">All Hotels</option>';
            hotels.forEach(h => {
                const opt = document.createElement('option');
                opt.value = h.hotel_name;
                opt.innerText = h.hotel_name;
                if (h.hotel_name === filterHotel) opt.selected = true;
                hotelFilterSelect.appendChild(opt);
            });
        }
    } catch(e) {
        console.error("Error loading hotel filter choices:", e);
    }

    async function loadRooms() {
        const roomsContainer = document.getElementById('rooms-list');
        if (!roomsContainer) return;
        roomsContainer.innerHTML = '<div class="empty-state"><div class="spinner"></div></div>';

        try {
            const rooms = await fetch(`${API_BASE_URL}/rooms/`).then(r => r.json());
            
            const targetHotel = hotelFilterSelect ? hotelFilterSelect.value : filterHotel;
            const targetType = typeFilterSelect ? typeFilterSelect.value : '';
            const targetCapacity = capacityFilterSelect ? capacityFilterSelect.value : '';

            const filtered = rooms.filter(room => {
                const matchesHotel = !targetHotel || room.hotel_name === targetHotel;
                const matchesType = !targetType || room.room_type === targetType;
                const matchesCapacity = !targetCapacity || room.capacity >= parseInt(targetCapacity);
                return matchesHotel && matchesType && matchesCapacity;
            });

            roomsContainer.innerHTML = '';
            if (filtered.length === 0) {
                roomsContainer.innerHTML = '<div class="empty-state"><i class="fas fa-bed"></i><p>No rooms available for your selections.</p></div>';
                return;
            }

            filtered.forEach(room => {
                const isAvailable = room.status === 'Available';
                const card = document.createElement('div');
                card.className = 'card';
                card.innerHTML = `
                    <div class="card-img-placeholder">
                        <i class="fas fa-bed"></i>
                    </div>
                    <div class="card-content">
                        <h3 class="card-title">${room.hotel_name} - Room ${room.room_number}</h3>
                        <p class="card-location"><i class="fas fa-door-open"></i> Type: ${room.room_type}</p>
                        <div class="card-meta-list">
                            <div class="card-meta-item"><i class="fas fa-users"></i> Capacity: ${room.capacity} Persons</div>
                            <div class="card-meta-item">
                                <i class="fas fa-info-circle"></i> Status: 
                                <span class="status-indicator ${isAvailable ? 'available' : 'booked'}">${room.status}</span>
                            </div>
                        </div>
                        <div class="card-price-section">
                            <div class="card-price">₹${room.price.toLocaleString()} <span>/ Night</span></div>
                            ${isAvailable 
                                ? `<a href="booking.html?hotel=${encodeURIComponent(room.hotel_name)}&room_number=${room.room_number}&price=${room.price}" class="btn btn-primary btn-sm">Book Now</a>`
                                : `<button class="btn btn-secondary btn-sm" disabled>Occupied</button>`
                            }
                        </div>
                    </div>
                `;
                roomsContainer.appendChild(card);
            });

        } catch (e) {
            roomsContainer.innerHTML = '<div class="empty-state">Failed to load rooms. Please try again.</div>';
        }
    }

    if (hotelFilterSelect) hotelFilterSelect.addEventListener('change', loadRooms);
    if (typeFilterSelect) typeFilterSelect.addEventListener('change', loadRooms);
    if (capacityFilterSelect) capacityFilterSelect.addEventListener('change', loadRooms);

    loadRooms();
}

// ==========================================
// 4. BOOKING PAGE LOGIC
// ==========================================
async function initBookingPage() {
    const params = new URLSearchParams(window.location.search);
    const hotelVal = params.get('hotel') || '';
    const roomVal = params.get('room_number') || '';
    const priceVal = parseFloat(params.get('price') || '0');

    const form = document.getElementById('booking-form');
    const hotelInput = document.getElementById('b-hotel-name');
    const roomInput = document.getElementById('b-room-number');
    const checkInInput = document.getElementById('b-check-in');
    const checkOutInput = document.getElementById('b-check-out');
    
    const summaryHotel = document.getElementById('sum-hotel');
    const summaryRoom = document.getElementById('sum-room');
    const summaryNights = document.getElementById('sum-nights');
    const summaryPrice = document.getElementById('sum-price');
    const summaryTotal = document.getElementById('sum-total');

    if (hotelInput) hotelInput.value = hotelVal;
    if (roomInput) roomInput.value = roomVal;

    if (summaryHotel) summaryHotel.innerText = hotelVal || 'Not Selected';
    if (summaryRoom) summaryRoom.innerText = roomVal ? `Room ${roomVal}` : 'Not Selected';
    if (summaryPrice) summaryPrice.innerText = `₹${priceVal.toLocaleString()}`;

    // Populate registered customer selection
    const customerSelect = document.getElementById('b-customer');
    if (customerSelect) {
        try {
            const customers = await fetch(`${API_BASE_URL}/customers/`).then(r => r.json());
            customerSelect.innerHTML = '<option value="">-- Choose Customer --</option>';
            customers.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.full_name;
                opt.innerText = `${c.full_name} (${c.email})`;
                customerSelect.appendChild(opt);
            });
        } catch (e) {
            console.error("Error loading customers into booking select list:", e);
        }
    }

    let nights = 0;
    let totalAmount = 0;

    function recalculatePrice() {
        const inDate = new Date(checkInInput.value);
        const outDate = new Date(checkOutInput.value);

        if (checkInInput.value && checkOutInput.value && outDate > inDate) {
            const diffTime = Math.abs(outDate - inDate);
            nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            totalAmount = nights * priceVal;
            
            if (summaryNights) summaryNights.innerText = `${nights} Nights`;
            if (summaryTotal) summaryTotal.innerText = `₹${totalAmount.toLocaleString()}`;
        } else {
            nights = 0;
            totalAmount = 0;
            if (summaryNights) summaryNights.innerText = '0 Nights';
            if (summaryTotal) summaryTotal.innerText = '₹0';
        }
    }

    if (checkInInput) checkInInput.addEventListener('change', recalculatePrice);
    if (checkOutInput) checkOutInput.addEventListener('change', recalculatePrice);

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const customerName = customerSelect.value || document.getElementById('b-customer-name-text').value;
            if (!customerName) {
                showToast("Please choose or enter a customer name.", "error");
                return;
            }

            if (nights <= 0) {
                showToast("Check-out date must be after check-in date.", "error");
                return;
            }

            try {
                // Determine next booking ID
                const bookings = await fetch(`${API_BASE_URL}/bookings/`).then(r => r.json());
                const maxId = bookings.reduce((max, b) => b.booking_id > max ? b.booking_id : max, 9000);
                const nextBookingId = maxId + 1;

                const payload = {
                    booking_id: nextBookingId,
                    customer_name: customerName,
                    hotel_name: hotelInput.value,
                    room_number: parseInt(roomInput.value),
                    check_in: checkInInput.value,
                    check_out: checkOutInput.value,
                    total_amount: totalAmount,
                    booking_status: 'Pending'
                };

                const res = await fetch(`${API_BASE_URL}/bookings/add/`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                const data = await res.json();
                if (!res.ok) {
                    showToast(data.error || "Failed to submit booking request.", "error");
                    return;
                }

                showToast("Booking recorded successfully! Redirecting to secure checkout...", "success");
                setTimeout(() => {
                    window.location.href = `payment.html?booking_id=${nextBookingId}&amount=${totalAmount}&customer_name=${encodeURIComponent(customerName)}`;
                }, 1500);

            } catch (err) {
                showToast("Connection error. Could not book room.", "error");
            }
        });
    }
}

// ==========================================
// 5. PAYMENT PAGE LOGIC
// ==========================================
function initPaymentPage() {
    const params = new URLSearchParams(window.location.search);
    const bookingId = params.get('booking_id') || '';
    const amountVal = parseFloat(params.get('amount') || '0');
    const customerVal = params.get('customer_name') || '';

    const form = document.getElementById('payment-form');
    const bookingInput = document.getElementById('p-booking-id');
    const customerInput = document.getElementById('p-customer-name');
    const amountInput = document.getElementById('p-amount');

    if (bookingInput) bookingInput.value = bookingId;
    if (customerInput) customerInput.value = customerVal;
    if (amountInput) amountInput.value = amountVal;

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const method = document.getElementById('p-method').value;
            const status = document.getElementById('p-status').value;

            try {
                // Determine next payment ID
                const payments = await fetch(`${API_BASE_URL}/payments/`).then(r => r.json());
                const maxId = payments.reduce((max, p) => p.payment_id > max ? p.payment_id : max, 7000);
                const nextPaymentId = maxId + 1;

                const payload = {
                    payment_id: nextPaymentId,
                    booking_id: parseInt(bookingInput.value),
                    customer_name: customerInput.value,
                    amount: parseFloat(amountInput.value),
                    payment_method: method,
                    payment_status: status
                };

                const res = await fetch(`${API_BASE_URL}/payments/add/`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                const data = await res.json();
                if (!res.ok) {
                    showToast(data.error || "Payment recording failed.", "error");
                    return;
                }

                if (status === 'Success') {
                    showToast("Payment processed successfully! Booking Confirmed.", "success");
                } else {
                    showToast(`Payment marked as ${status}. Booking remains Pending.`, "warning");
                }

                setTimeout(() => {
                    window.location.href = 'dashboard.html?tab=bookings';
                }, 2000);

            } catch (err) {
                showToast("Connection error. Could not record payment.", "error");
            }
        });
    }
}

// ==========================================
// 6. ADMIN DASHBOARD PAGE LOGIC
// ==========================================
let currentTab = 'hotels';

function initDashboardPage() {
    // Parse URL params for active tab
    const urlParams = new URLSearchParams(window.location.search);
    const activeTabParam = urlParams.get('tab');
    if (activeTabParam) {
        currentTab = activeTabParam;
    }

    // Setup sidebar tab switching
    const tabs = document.querySelectorAll('.dashboard-tab-btn');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            const tabName = tab.getAttribute('data-tab');
            currentTab = tabName;
            
            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });
            document.getElementById(`tab-${tabName}`).classList.add('active');
            
            loadTabContent(tabName);
        });

        // Trigger click if it matches active tab
        if (tab.getAttribute('data-tab') === currentTab) {
            tab.click();
        }
    });

    // Close modals on overlays
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('active');
            }
        });
    });

    document.querySelectorAll('.modal-close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal-overlay').classList.remove('active');
        });
    });

    // Dynamic stats on dashboard top bar
    loadDashboardHeaderStats();
}

async function loadDashboardHeaderStats() {
    try {
        const [hotels, rooms, bookings, payments] = await Promise.all([
            fetch(`${API_BASE_URL}/hotels/`).then(r => r.json()),
            fetch(`${API_BASE_URL}/rooms/`).then(r => r.json()),
            fetch(`${API_BASE_URL}/bookings/`).then(r => r.json()),
            fetch(`${API_BASE_URL}/payments/`).then(r => r.json())
        ]);
        
        document.getElementById('dash-hotels-count').innerText = hotels.length || 0;
        document.getElementById('dash-rooms-count').innerText = rooms.length || 0;
        document.getElementById('dash-bookings-count').innerText = bookings.length || 0;
        document.getElementById('dash-payments-count').innerText = payments.length || 0;
    } catch (e) {
        console.error("Error loading dashboard stats:", e);
    }
}

function loadTabContent(tabName) {
    if (tabName === 'hotels') loadHotelsTable();
    else if (tabName === 'rooms') loadRoomsTable();
    else if (tabName === 'customers') loadCustomersTable();
    else if (tabName === 'bookings') loadBookingsTable();
    else if (tabName === 'payments') loadPaymentsTable();
}

// Global modal operations helper
function openAddModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    
    // Reset forms inside the modal
    const form = modal.querySelector('form');
    if (form) form.reset();
    
    modal.classList.add('active');
}

function closeOverlay(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// ------------------------------------------
// ADMIN: HOTELS MANAGER
// ------------------------------------------
async function loadHotelsTable() {
    const tbody = document.getElementById('hotels-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="8" class="text-center">Loading hotels...</td></tr>';

    try {
        const hotels = await fetch(`${API_BASE_URL}/hotels/`).then(r => r.json());
        tbody.innerHTML = '';
        
        if (hotels.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">No hotels found. Click "Add Hotel" to register one.</td></tr>';
            return;
        }

        hotels.forEach(hotel => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${hotel.hotel_id}</strong></td>
                <td>${hotel.hotel_name}</td>
                <td>${hotel.location}</td>
                <td>${hotel.city}</td>
                <td><span style="color: var(--warning)"><i class="fas fa-star"></i> ${hotel.rating}</span></td>
                <td>${hotel.contact}</td>
                <td>${hotel.email}</td>
                <td>
                    <div class="actions-cell">
                        <button class="icon-btn icon-btn-edit" onclick="editHotel(${hotel.hotel_id})"><i class="fas fa-edit"></i></button>
                        <button class="icon-btn icon-btn-delete" onclick="deleteHotelPrompt(${hotel.hotel_id})"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Set up filtering
        const searchInput = document.getElementById('hotels-search-input');
        if (searchInput) {
            searchInput.oninput = () => {
                const query = searchInput.value.toLowerCase();
                const rows = tbody.querySelectorAll('tr');
                rows.forEach(row => {
                    const text = row.innerText.toLowerCase();
                    row.style.display = text.includes(query) ? '' : 'none';
                });
            };
        }

    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="color: var(--error)">Failed to load data.</td></tr>';
    }
}

// Add Hotel
const addHotelForm = document.getElementById('add-hotel-form');
if (addHotelForm) {
    addHotelForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Auto increment logic
        const hotels = await fetch(`${API_BASE_URL}/hotels/`).then(r => r.json());
        const maxId = hotels.reduce((max, h) => h.hotel_id > max ? h.hotel_id : max, 100);
        const nextId = maxId + 1;

        const payload = {
            hotel_id: nextId,
            hotel_name: document.getElementById('add-hotel-name').value,
            location: document.getElementById('add-hotel-location').value,
            city: document.getElementById('add-hotel-city').value,
            rating: parseFloat(document.getElementById('add-hotel-rating').value),
            contact: document.getElementById('add-hotel-contact').value,
            email: document.getElementById('add-hotel-email').value
        };

        try {
            const res = await fetch(`${API_BASE_URL}/hotels/add/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                showToast(data.error || "Failed to add hotel.", "error");
                return;
            }

            showToast("Hotel added successfully!");
            closeOverlay('modal-add-hotel');
            loadHotelsTable();
            loadDashboardHeaderStats();
        } catch (e) {
            showToast("Network error.", "error");
        }
    });
}

// Edit Hotel Loader
async function editHotel(hotelId) {
    try {
        const hotels = await fetch(`${API_BASE_URL}/hotels/`).then(r => r.json());
        const hotel = hotels.find(h => h.hotel_id === hotelId);
        if (!hotel) return;

        document.getElementById('edit-hotel-id').value = hotel.hotel_id;
        document.getElementById('edit-hotel-name').value = hotel.hotel_name;
        document.getElementById('edit-hotel-location').value = hotel.location;
        document.getElementById('edit-hotel-city').value = hotel.city;
        document.getElementById('edit-hotel-rating').value = hotel.rating;
        document.getElementById('edit-hotel-contact').value = hotel.contact;
        document.getElementById('edit-hotel-email').value = hotel.email;

        openAddModal('modal-edit-hotel');
    } catch (e) {
        showToast("Error retrieving details.", "error");
    }
}

// Edit Hotel Submitter
const editHotelForm = document.getElementById('edit-hotel-form');
if (editHotelForm) {
    editHotelForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const hotelId = document.getElementById('edit-hotel-id').value;

        const payload = {
            hotel_name: document.getElementById('edit-hotel-name').value,
            location: document.getElementById('edit-hotel-location').value,
            city: document.getElementById('edit-hotel-city').value,
            rating: parseFloat(document.getElementById('edit-hotel-rating').value),
            contact: document.getElementById('edit-hotel-contact').value,
            email: document.getElementById('edit-hotel-email').value
        };

        try {
            const res = await fetch(`${API_BASE_URL}/hotels/update/${hotelId}/`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                showToast(data.error || "Failed to update hotel.", "error");
                return;
            }

            showToast("Hotel updated successfully!");
            closeOverlay('modal-edit-hotel');
            loadHotelsTable();
        } catch (e) {
            showToast("Network error.", "error");
        }
    });
}

// Delete Hotel Prompt
async function deleteHotelPrompt(hotelId) {
    if (confirm(`Are you sure you want to delete Hotel with ID: ${hotelId}?`)) {
        try {
            const res = await fetch(`${API_BASE_URL}/hotels/delete/${hotelId}/`, { method: 'DELETE' });
            if (res.ok) {
                showToast("Hotel deleted successfully!");
                loadHotelsTable();
                loadDashboardHeaderStats();
            } else {
                const data = await res.json();
                showToast(data.error || "Delete failed.", "error");
            }
        } catch (e) {
            showToast("Connection failed.", "error");
        }
    }
}

// ------------------------------------------
// ADMIN: ROOMS MANAGER
// ------------------------------------------
async function loadRoomsTable() {
    const tbody = document.getElementById('rooms-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="8" class="text-center">Loading rooms...</td></tr>';

    try {
        const rooms = await fetch(`${API_BASE_URL}/rooms/`).then(r => r.json());
        tbody.innerHTML = '';
        
        if (rooms.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">No rooms registered. Click "Add Room".</td></tr>';
            return;
        }

        rooms.forEach(room => {
            const isAvail = room.status === 'Available';
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${room.room_id}</strong></td>
                <td>${room.hotel_name}</td>
                <td>${room.room_number}</td>
                <td>${room.room_type}</td>
                <td><strong>₹${room.price.toLocaleString()}</strong></td>
                <td>${room.capacity} Persons</td>
                <td><span class="status-indicator ${isAvail ? 'available' : 'booked'}">${room.status}</span></td>
                <td>
                    <div class="actions-cell">
                        <button class="icon-btn icon-btn-edit" onclick="editRoom(${room.room_id})"><i class="fas fa-edit"></i></button>
                        <button class="icon-btn icon-btn-delete" onclick="deleteRoomPrompt(${room.room_id})"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Set up filtering
        const searchInput = document.getElementById('rooms-search-input');
        if (searchInput) {
            searchInput.oninput = () => {
                const query = searchInput.value.toLowerCase();
                const rows = tbody.querySelectorAll('tr');
                rows.forEach(row => {
                    const text = row.innerText.toLowerCase();
                    row.style.display = text.includes(query) ? '' : 'none';
                });
            };
        }

    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center" style="color: var(--error)">Failed to load data.</td></tr>';
    }
}

// Setup Hotels Choices in Add Room Form
async function populateHotelOptionsForRooms(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;
    try {
        const hotels = await fetch(`${API_BASE_URL}/hotels/`).then(r => r.json());
        select.innerHTML = '';
        hotels.forEach(h => {
            const opt = document.createElement('option');
            opt.value = h.hotel_name;
            opt.innerText = h.hotel_name;
            select.appendChild(opt);
        });
    } catch(e) {
        console.error("Error setting hotel choices:", e);
    }
}

// Add Room Form Trigger Setup
const addRoomTrigger = document.querySelector('[onclick="openAddModal(\'modal-add-room\')"]');
if (addRoomTrigger) {
    addRoomTrigger.addEventListener('click', () => {
        populateHotelOptionsForRooms('add-room-hotel');
    });
}

// Add Room Submission
const addRoomForm = document.getElementById('add-room-form');
if (addRoomForm) {
    addRoomForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const rooms = await fetch(`${API_BASE_URL}/rooms/`).then(r => r.json());
        const maxId = rooms.reduce((max, r) => r.room_id > max ? r.room_id : max, 200);
        const nextId = maxId + 1;

        const payload = {
            room_id: nextId,
            hotel_name: document.getElementById('add-room-hotel').value,
            room_number: parseInt(document.getElementById('add-room-number').value),
            room_type: document.getElementById('add-room-type').value,
            price: parseFloat(document.getElementById('add-room-price').value),
            capacity: parseInt(document.getElementById('add-room-capacity').value),
            status: document.getElementById('add-room-status').value
        };

        try {
            const res = await fetch(`${API_BASE_URL}/rooms/add/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                showToast(data.error || "Failed to add room.", "error");
                return;
            }

            showToast("Room added successfully!");
            closeOverlay('modal-add-room');
            loadRoomsTable();
            loadDashboardHeaderStats();
        } catch (e) {
            showToast("Network error.", "error");
        }
    });
}

// Edit Room Details Loader
async function editRoom(roomId) {
    try {
        await populateHotelOptionsForRooms('edit-room-hotel');
        const rooms = await fetch(`${API_BASE_URL}/rooms/`).then(r => r.json());
        const room = rooms.find(r => r.room_id === roomId);
        if (!room) return;

        document.getElementById('edit-room-id').value = room.room_id;
        document.getElementById('edit-room-hotel').value = room.hotel_name;
        document.getElementById('edit-room-number').value = room.room_number;
        document.getElementById('edit-room-type').value = room.room_type;
        document.getElementById('edit-room-price').value = room.price;
        document.getElementById('edit-room-capacity').value = room.capacity;
        document.getElementById('edit-room-status').value = room.status;

        openAddModal('modal-edit-room');
    } catch (e) {
        showToast("Error retrieving details.", "error");
    }
}

// Edit Room Form Submitter
const editRoomForm = document.getElementById('edit-room-form');
if (editRoomForm) {
    editRoomForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const roomId = document.getElementById('edit-room-id').value;

        const payload = {
            hotel_name: document.getElementById('edit-room-hotel').value,
            room_number: parseInt(document.getElementById('edit-room-number').value),
            room_type: document.getElementById('edit-room-type').value,
            price: parseFloat(document.getElementById('edit-room-price').value),
            capacity: parseInt(document.getElementById('edit-room-capacity').value),
            status: document.getElementById('edit-room-status').value
        };

        try {
            const res = await fetch(`${API_BASE_URL}/rooms/update/${roomId}/`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                showToast(data.error || "Failed to update room.", "error");
                return;
            }

            showToast("Room updated successfully!");
            closeOverlay('modal-edit-room');
            loadRoomsTable();
        } catch (e) {
            showToast("Network error.", "error");
        }
    });
}

// Delete Room
async function deleteRoomPrompt(roomId) {
    if (confirm(`Are you sure you want to delete Room with ID: ${roomId}?`)) {
        try {
            const res = await fetch(`${API_BASE_URL}/rooms/delete/${roomId}/`, { method: 'DELETE' });
            if (res.ok) {
                showToast("Room deleted successfully!");
                loadRoomsTable();
                loadDashboardHeaderStats();
            } else {
                const data = await res.json();
                showToast(data.error || "Delete failed.", "error");
            }
        } catch (e) {
            showToast("Connection failed.", "error");
        }
    }
}

// ------------------------------------------
// ADMIN: CUSTOMERS MANAGER
// ------------------------------------------
async function loadCustomersTable() {
    const tbody = document.getElementById('customers-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="7" class="text-center">Loading customers...</td></tr>';

    try {
        const customers = await fetch(`${API_BASE_URL}/customers/`).then(r => r.json());
        tbody.innerHTML = '';
        
        if (customers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center">No customers registered yet.</td></tr>';
            return;
        }

        customers.forEach(cust => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${cust.customer_id}</strong></td>
                <td>${cust.full_name}</td>
                <td>${cust.email}</td>
                <td>${cust.phone}</td>
                <td>${cust.city}</td>
                <td>${cust.address}</td>
                <td>
                    <div class="actions-cell">
                        <button class="icon-btn icon-btn-edit" onclick="editCustomer(${cust.customer_id})"><i class="fas fa-edit"></i></button>
                        <button class="icon-btn icon-btn-delete" onclick="deleteCustomerPrompt(${cust.customer_id})"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Set up filtering
        const searchInput = document.getElementById('customers-search-input');
        if (searchInput) {
            searchInput.oninput = () => {
                const query = searchInput.value.toLowerCase();
                const rows = tbody.querySelectorAll('tr');
                rows.forEach(row => {
                    const text = row.innerText.toLowerCase();
                    row.style.display = text.includes(query) ? '' : 'none';
                });
            };
        }

    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center" style="color: var(--error)">Failed to load data.</td></tr>';
    }
}

// Add Customer Submitter
const addCustomerForm = document.getElementById('add-customer-form');
if (addCustomerForm) {
    addCustomerForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const customers = await fetch(`${API_BASE_URL}/customers/`).then(r => r.json());
        const maxId = customers.reduce((max, c) => c.customer_id > max ? c.customer_id : max, 500);
        const nextId = maxId + 1;

        const payload = {
            customer_id: nextId,
            full_name: document.getElementById('add-cust-name').value,
            email: document.getElementById('add-cust-email').value,
            phone: document.getElementById('add-cust-phone').value,
            city: document.getElementById('add-cust-city').value,
            address: document.getElementById('add-cust-address').value
        };

        try {
            const res = await fetch(`${API_BASE_URL}/customers/add/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                showToast(data.error || "Failed to register customer.", "error");
                return;
            }

            showToast("Customer registered successfully!");
            
            // Check if we are on the customer.html page or modal
            if (document.getElementById('modal-add-customer')) {
                closeOverlay('modal-add-customer');
                loadCustomersTable();
            } else {
                // If it is just a standalone form, reset it
                addCustomerForm.reset();
            }
            loadDashboardHeaderStats();
        } catch (e) {
            showToast("Network error.", "error");
        }
    });
}

// Edit Customer Loader
async function editCustomer(customerId) {
    try {
        const customers = await fetch(`${API_BASE_URL}/customers/`).then(r => r.json());
        const cust = customers.find(c => c.customer_id === customerId);
        if (!cust) return;

        document.getElementById('edit-cust-id').value = cust.customer_id;
        document.getElementById('edit-cust-name').value = cust.full_name;
        document.getElementById('edit-cust-email').value = cust.email;
        document.getElementById('edit-cust-phone').value = cust.phone;
        document.getElementById('edit-cust-city').value = cust.city;
        document.getElementById('edit-cust-address').value = cust.address;

        openAddModal('modal-edit-customer');
    } catch (e) {
        showToast("Error retrieving details.", "error");
    }
}

// Edit Customer Submitter
const editCustomerForm = document.getElementById('edit-customer-form');
if (editCustomerForm) {
    editCustomerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const customerId = document.getElementById('edit-cust-id').value;

        const payload = {
            full_name: document.getElementById('edit-cust-name').value,
            email: document.getElementById('edit-cust-email').value,
            phone: document.getElementById('edit-cust-phone').value,
            city: document.getElementById('edit-cust-city').value,
            address: document.getElementById('edit-cust-address').value
        };

        try {
            const res = await fetch(`${API_BASE_URL}/customers/update/${customerId}/`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                showToast(data.error || "Failed to update customer.", "error");
                return;
            }

            showToast("Customer details updated successfully!");
            closeOverlay('modal-edit-customer');
            loadCustomersTable();
        } catch (e) {
            showToast("Network error.", "error");
        }
    });
}

// Delete Customer
async function deleteCustomerPrompt(customerId) {
    if (confirm(`Are you sure you want to delete Customer with ID: ${customerId}?`)) {
        try {
            const res = await fetch(`${API_BASE_URL}/customers/delete/${customerId}/`, { method: 'DELETE' });
            if (res.ok) {
                showToast("Customer deleted successfully!");
                loadCustomersTable();
                loadDashboardHeaderStats();
            } else {
                const data = await res.json();
                showToast(data.error || "Delete failed.", "error");
            }
        } catch (e) {
            showToast("Connection failed.", "error");
        }
    }
}

// ------------------------------------------
// ADMIN: BOOKINGS MANAGER
// ------------------------------------------
async function loadBookingsTable() {
    const tbody = document.getElementById('bookings-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="9" class="text-center">Loading bookings...</td></tr>';

    try {
        const bookings = await fetch(`${API_BASE_URL}/bookings/`).then(r => r.json());
        tbody.innerHTML = '';
        
        if (bookings.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" class="text-center">No bookings recorded.</td></tr>';
            return;
        }

        bookings.forEach(b => {
            let badgeClass = 'status-indicator pending';
            if (b.booking_status === 'Confirmed') badgeClass = 'status-indicator available';
            if (b.booking_status === 'Cancelled') badgeClass = 'status-indicator booked';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${b.booking_id}</strong></td>
                <td>${b.customer_name}</td>
                <td>${b.hotel_name}</td>
                <td>Room ${b.room_number}</td>
                <td>${b.check_in}</td>
                <td>${b.check_out}</td>
                <td><strong>₹${b.total_amount.toLocaleString()}</strong></td>
                <td><span class="${badgeClass}">${b.booking_status}</span></td>
                <td>
                    <div class="actions-cell">
                        <button class="icon-btn icon-btn-edit" onclick="editBooking(${b.booking_id})"><i class="fas fa-edit"></i></button>
                        <button class="icon-btn icon-btn-delete" onclick="deleteBookingPrompt(${b.booking_id})"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Set up filtering
        const searchInput = document.getElementById('bookings-search-input');
        if (searchInput) {
            searchInput.oninput = () => {
                const query = searchInput.value.toLowerCase();
                const rows = tbody.querySelectorAll('tr');
                rows.forEach(row => {
                    const text = row.innerText.toLowerCase();
                    row.style.display = text.includes(query) ? '' : 'none';
                });
            };
        }

    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="9" class="text-center" style="color: var(--error)">Failed to load data.</td></tr>';
    }
}

// Add Booking Modal Fields Initialization
async function populateFormFieldsForBookingModal() {
    const custSelect = document.getElementById('add-book-customer');
    const hotelSelect = document.getElementById('add-book-hotel');
    const roomSelect = document.getElementById('add-book-room');

    if (!custSelect || !hotelSelect || !roomSelect) return;

    try {
        const [customers, hotels, rooms] = await Promise.all([
            fetch(`${API_BASE_URL}/customers/`).then(r => r.json()),
            fetch(`${API_BASE_URL}/hotels/`).then(r => r.json()),
            fetch(`${API_BASE_URL}/rooms/`).then(r => r.json())
        ]);

        // Populate customer list
        custSelect.innerHTML = '<option value="">Choose Customer</option>';
        customers.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.full_name;
            opt.innerText = c.full_name;
            custSelect.appendChild(opt);
        });

        // Populate hotel list
        hotelSelect.innerHTML = '<option value="">Choose Hotel</option>';
        hotels.forEach(h => {
            const opt = document.createElement('option');
            opt.value = h.hotel_name;
            opt.innerText = h.hotel_name;
            hotelSelect.appendChild(opt);
        });

        // Dynamic room loading based on selected hotel
        hotelSelect.onchange = () => {
            roomSelect.innerHTML = '<option value="">Choose Room</option>';
            const selectedHotel = hotelSelect.value;
            const availableRooms = rooms.filter(r => r.hotel_name === selectedHotel && r.status === 'Available');
            
            availableRooms.forEach(room => {
                const opt = document.createElement('option');
                opt.value = room.room_number;
                opt.setAttribute('data-price', room.price);
                opt.innerText = `Room ${room.room_number} - Type: ${room.room_type} (₹${room.price}/night)`;
                roomSelect.appendChild(opt);
            });
        };

    } catch(e) {
        console.error("Error setting up booking modal selectors:", e);
    }
}

const addBookingTrigger = document.querySelector('[onclick="openAddModal(\'modal-add-booking\')"]');
if (addBookingTrigger) {
    addBookingTrigger.addEventListener('click', () => {
        populateFormFieldsForBookingModal();
    });
}

// Add Booking Form Submitter
const addBookingForm = document.getElementById('add-booking-form');
if (addBookingForm) {
    addBookingForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const bookings = await fetch(`${API_BASE_URL}/bookings/`).then(r => r.json());
        const maxId = bookings.reduce((max, b) => b.booking_id > max ? b.booking_id : max, 9000);
        const nextId = maxId + 1;

        const checkIn = document.getElementById('add-book-checkin').value;
        const checkOut = document.getElementById('add-book-checkout').value;
        const roomSelect = document.getElementById('add-book-room');
        const selectedOpt = roomSelect.options[roomSelect.selectedIndex];
        const pricePerNight = parseFloat(selectedOpt.getAttribute('data-price') || '0');

        // Total Amount logic
        const inDate = new Date(checkIn);
        const outDate = new Date(checkOut);
        const nights = Math.max(1, Math.ceil(Math.abs(outDate - inDate) / (1000 * 60 * 60 * 24)));
        const amount = nights * pricePerNight;

        const payload = {
            booking_id: nextId,
            customer_name: document.getElementById('add-book-customer').value,
            hotel_name: document.getElementById('add-book-hotel').value,
            room_number: parseInt(roomSelect.value),
            check_in: checkIn,
            check_out: checkOut,
            total_amount: amount,
            booking_status: document.getElementById('add-book-status').value
        };

        try {
            const res = await fetch(`${API_BASE_URL}/bookings/add/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                showToast(data.error || "Failed to record booking.", "error");
                return;
            }

            showToast("Booking created successfully!");
            closeOverlay('modal-add-booking');
            loadBookingsTable();
            loadDashboardHeaderStats();
        } catch (e) {
            showToast("Network error.", "error");
        }
    });
}

// Edit Booking Loader
async function editBooking(bookingId) {
    try {
        const bookings = await fetch(`${API_BASE_URL}/bookings/`).then(r => r.json());
        const b = bookings.find(item => item.booking_id === bookingId);
        if (!b) return;

        document.getElementById('edit-book-id').value = b.booking_id;
        document.getElementById('edit-book-customer').value = b.customer_name;
        document.getElementById('edit-book-hotel').value = b.hotel_name;
        document.getElementById('edit-book-room').value = b.room_number;
        document.getElementById('edit-book-checkin').value = b.check_in;
        document.getElementById('edit-book-checkout').value = b.check_out;
        document.getElementById('edit-book-amount').value = b.total_amount;
        document.getElementById('edit-book-status').value = b.booking_status;

        openAddModal('modal-edit-booking');
    } catch (e) {
        showToast("Error retrieving details.", "error");
    }
}

// Edit Booking Submitter
const editBookingForm = document.getElementById('edit-booking-form');
if (editBookingForm) {
    editBookingForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const bookingId = document.getElementById('edit-book-id').value;

        const payload = {
            customer_name: document.getElementById('edit-book-customer').value,
            hotel_name: document.getElementById('edit-book-hotel').value,
            room_number: parseInt(document.getElementById('edit-book-room').value),
            check_in: document.getElementById('edit-book-checkin').value,
            check_out: document.getElementById('edit-book-checkout').value,
            total_amount: parseFloat(document.getElementById('edit-book-amount').value),
            booking_status: document.getElementById('edit-book-status').value
        };

        try {
            const res = await fetch(`${API_BASE_URL}/bookings/update/${bookingId}/`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                showToast(data.error || "Failed to update booking.", "error");
                return;
            }

            showToast("Booking updated successfully!");
            closeOverlay('modal-edit-booking');
            loadBookingsTable();
        } catch (e) {
            showToast("Network error.", "error");
        }
    });
}

// Delete Booking
async function deleteBookingPrompt(bookingId) {
    if (confirm(`Are you sure you want to delete Booking with ID: ${bookingId}? This will automatically make the room Available.`)) {
        try {
            const res = await fetch(`${API_BASE_URL}/bookings/delete/${bookingId}/`, { method: 'DELETE' });
            if (res.ok) {
                showToast("Booking deleted successfully!");
                loadBookingsTable();
                loadDashboardHeaderStats();
            } else {
                const data = await res.json();
                showToast(data.error || "Delete failed.", "error");
            }
        } catch (e) {
            showToast("Connection failed.", "error");
        }
    }
}

// ------------------------------------------
// ADMIN: PAYMENTS MANAGER
// ------------------------------------------
async function loadPaymentsTable() {
    const tbody = document.getElementById('payments-table-body');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="7" class="text-center">Loading payments...</td></tr>';

    try {
        const payments = await fetch(`${API_BASE_URL}/payments/`).then(r => r.json());
        tbody.innerHTML = '';
        
        if (payments.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center">No payment history recorded.</td></tr>';
            return;
        }

        payments.forEach(p => {
            let statusClass = 'status-indicator pending';
            if (p.payment_status === 'Success') statusClass = 'status-indicator available';
            if (p.payment_status === 'Failed') statusClass = 'status-indicator booked';

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${p.payment_id}</strong></td>
                <td>Booking #${p.booking_id}</td>
                <td>${p.customer_name}</td>
                <td><strong>₹${p.amount.toLocaleString()}</strong></td>
                <td>${p.payment_method}</td>
                <td><span class="${statusClass}">${p.payment_status}</span></td>
                <td>
                    <div class="actions-cell">
                        <button class="icon-btn icon-btn-edit" onclick="editPayment(${p.payment_id})"><i class="fas fa-edit"></i></button>
                        <button class="icon-btn icon-btn-delete" onclick="deletePaymentPrompt(${p.payment_id})"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });

        // Set up filtering
        const searchInput = document.getElementById('payments-search-input');
        if (searchInput) {
            searchInput.oninput = () => {
                const query = searchInput.value.toLowerCase();
                const rows = tbody.querySelectorAll('tr');
                rows.forEach(row => {
                    const text = row.innerText.toLowerCase();
                    row.style.display = text.includes(query) ? '' : 'none';
                });
            };
        }

    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center" style="color: var(--error)">Failed to load data.</td></tr>';
    }
}

// Add Payment Modal Fields Setup
async function populateFormFieldsForPaymentModal() {
    const bookSelect = document.getElementById('add-pay-booking');
    if (!bookSelect) return;

    try {
        const bookings = await fetch(`${API_BASE_URL}/bookings/`).then(r => r.json());
        bookSelect.innerHTML = '<option value="">Choose Booking</option>';
        bookings.forEach(b => {
            const opt = document.createElement('option');
            opt.value = b.booking_id;
            opt.setAttribute('data-customer', b.customer_name);
            opt.setAttribute('data-amount', b.total_amount);
            opt.innerText = `Booking #${b.booking_id} - ${b.customer_name} (₹${b.total_amount})`;
            bookSelect.appendChild(opt);
        });

        bookSelect.onchange = () => {
            const selectedOpt = bookSelect.options[bookSelect.selectedIndex];
            document.getElementById('add-pay-customer').value = selectedOpt.getAttribute('data-customer') || '';
            document.getElementById('add-pay-amount').value = selectedOpt.getAttribute('data-amount') || '';
        };

    } catch(e) {
        console.error("Error setting up payment modal selectors:", e);
    }
}

const addPaymentTrigger = document.querySelector('[onclick="openAddModal(\'modal-add-payment\')"]');
if (addPaymentTrigger) {
    addPaymentTrigger.addEventListener('click', () => {
        populateFormFieldsForPaymentModal();
    });
}

// Add Payment Form Submitter
const addPaymentForm = document.getElementById('add-payment-form');
if (addPaymentForm) {
    addPaymentForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const payments = await fetch(`${API_BASE_URL}/payments/`).then(r => r.json());
        const maxId = payments.reduce((max, p) => p.payment_id > max ? p.payment_id : max, 7000);
        const nextId = maxId + 1;

        const payload = {
            payment_id: nextId,
            booking_id: parseInt(document.getElementById('add-pay-booking').value),
            customer_name: document.getElementById('add-pay-customer').value,
            amount: parseFloat(document.getElementById('add-pay-amount').value),
            payment_method: document.getElementById('add-pay-method').value,
            payment_status: document.getElementById('add-pay-status').value
        };

        try {
            const res = await fetch(`${API_BASE_URL}/payments/add/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                showToast(data.error || "Failed to record payment.", "error");
                return;
            }

            showToast("Payment recorded successfully!");
            closeOverlay('modal-add-payment');
            loadPaymentsTable();
            loadDashboardHeaderStats();
        } catch (e) {
            showToast("Network error.", "error");
        }
    });
}

// Edit Payment Loader
async function editPayment(paymentId) {
    try {
        const payments = await fetch(`${API_BASE_URL}/payments/`).then(r => r.json());
        const p = payments.find(item => item.payment_id === paymentId);
        if (!p) return;

        document.getElementById('edit-pay-id').value = p.payment_id;
        document.getElementById('edit-pay-booking').value = p.booking_id;
        document.getElementById('edit-pay-customer').value = p.customer_name;
        document.getElementById('edit-pay-amount').value = p.amount;
        document.getElementById('edit-pay-method').value = p.payment_method;
        document.getElementById('edit-pay-status').value = p.payment_status;

        openAddModal('modal-edit-payment');
    } catch (e) {
        showToast("Error retrieving details.", "error");
    }
}

// Edit Payment Submitter
const editPaymentForm = document.getElementById('edit-payment-form');
if (editPaymentForm) {
    editPaymentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const paymentId = document.getElementById('edit-pay-id').value;

        const payload = {
            booking_id: parseInt(document.getElementById('edit-pay-booking').value),
            customer_name: document.getElementById('edit-pay-customer').value,
            amount: parseFloat(document.getElementById('edit-pay-amount').value),
            payment_method: document.getElementById('edit-pay-method').value,
            payment_status: document.getElementById('edit-pay-status').value
        };

        try {
            const res = await fetch(`${API_BASE_URL}/payments/update/${paymentId}/`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
                showToast(data.error || "Failed to update payment details.", "error");
                return;
            }

            showToast("Payment status updated successfully!");
            closeOverlay('modal-edit-payment');
            loadPaymentsTable();
        } catch (e) {
            showToast("Network error.", "error");
        }
    });
}

// Delete Payment
async function deletePaymentPrompt(paymentId) {
    if (confirm(`Are you sure you want to delete Payment record with ID: ${paymentId}?`)) {
        try {
            const res = await fetch(`${API_BASE_URL}/payments/delete/${paymentId}/`, { method: 'DELETE' });
            if (res.ok) {
                showToast("Payment record deleted successfully!");
                loadPaymentsTable();
                loadDashboardHeaderStats();
            } else {
                const data = await res.json();
                showToast(data.error || "Delete failed.", "error");
            }
        } catch (e) {
            showToast("Connection failed.", "error");
        }
    }
}
