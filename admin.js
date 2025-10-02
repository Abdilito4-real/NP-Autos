// Admin dashboard functionality
let adminCars = [];
let currentEditingCar = null;
let uploadedCarImages = [];

// DOM Elements
const adminCarsTable = document.getElementById('adminCarsTable');
const adminLoading = document.getElementById('adminLoading');
const addCarBtn = document.getElementById('addCarBtn');
const carFormModal = document.getElementById('carFormModal');
const closeCarFormModal = document.getElementById('closeCarFormModal');
const cancelCarForm = document.getElementById('cancelCarForm');
const saveCarBtn = document.getElementById('saveCarBtn');
const carFormTitle = document.getElementById('carFormTitle');
const imageUploadArea = document.getElementById('imageUploadArea');
const carImagesInput = document.getElementById('carImages');
const uploadedImagesContainer = document.getElementById('uploadedImages');

// Stats Elements
const totalCars = document.getElementById('totalCars');
const availableCars = document.getElementById('availableCars');
const soldCars = document.getElementById('soldCars');

// View Options
const viewOptions = document.querySelectorAll('.view-options button');

// Initialize admin functionality
document.addEventListener('DOMContentLoaded', function() {
    if (adminCarsTable) {
        loadAdminCars();
        setupAdminEventListeners();
    }
});

// Set up admin event listeners
function setupAdminEventListeners() {
    // Car form
    if (addCarBtn) {
        addCarBtn.addEventListener('click', openAddCarForm);
    }
    
    if (closeCarFormModal) {
        closeCarFormModal.addEventListener('click', closeCarForm);
    }
    
    if (cancelCarForm) {
        cancelCarForm.addEventListener('click', closeCarForm);
    }
    
    if (saveCarBtn) {
        saveCarBtn.addEventListener('click', saveCar);
    }
    
    // Image upload
    if (imageUploadArea) {
        imageUploadArea.addEventListener('click', () => carImagesInput.click());
    }
    
    if (carImagesInput) {
        carImagesInput.addEventListener('change', handleImageUpload);
    }
    
    // View options
    viewOptions.forEach(button => {
        button.addEventListener('click', function() {
            const view = this.getAttribute('data-view');
            filterAdminCars(view);
            
            // Update active state
            viewOptions.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
        });
    });
}

// Load cars for admin view
async function loadAdminCars() {
    try {
        if (adminLoading) adminLoading.style.display = 'block';
        
        const { data, error } = await supabase
            .from('cars')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        adminCars = data;
        renderAdminCarsTable(adminCars);
        updateAdminStats();
        
    } catch (error) {
        console.error('Error loading admin cars:', error);
        showAdminError('Error loading cars. Please try again.');
    } finally {
        if (adminLoading) adminLoading.style.display = 'none';
    }
}

// Render admin cars table
function renderAdminCarsTable(cars) {
    if (!adminCarsTable) return;
    
    if (cars.length === 0) {
        adminCarsTable.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 3rem;">
                    <i class="fas fa-car" style="font-size: 3rem; margin-bottom: 1rem; color: var(--secondary);"></i>
                    <h3>No cars found</h3>
                    <p>Get started by adding your first car to the inventory.</p>
                    <button class="btn btn-primary" onclick="openAddCarForm()">
                        <i class="fas fa-plus"></i> Add Your First Car
                    </button>
                </td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    
    cars.forEach(car => {
        const mainImage = car.images && car.images.length > 0 ? car.images[0] : 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80';
        const statusClass = car.status === 'available' ? 'status-available' : 'status-sold';
        const statusText = car.status === 'available' ? 'Available' : 'Sold';
        
        html += `
            <tr>
                <td>
                    <img src="${mainImage}" alt="${car.make} ${car.model}" 
                         style="width: 60px; height: 40px; object-fit: cover; border-radius: 4px;">
                </td>
                <td>
                    <strong>${car.make} ${car.model}</strong>
                    <br>
                    <small style="color: var(--secondary);">${car.meta.category}</small>
                </td>
                <td>${car.year}</td>
                <td>${formatCurrency(car.price)}</td>
                <td class="${statusClass}">${statusText}</td>
                <td>${formatDate(car.created_at)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-edit btn-sm edit-car" data-id="${car.id}">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-delete btn-sm delete-car" data-id="${car.id}">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    adminCarsTable.innerHTML = html;
    
    // Add event listeners to edit and delete buttons
    document.querySelectorAll('.edit-car').forEach(button => {
        button.addEventListener('click', function() {
            const carId = this.getAttribute('data-id');
            openEditCarForm(carId);
        });
    });
    
    document.querySelectorAll('.delete-car').forEach(button => {
        button.addEventListener('click', function() {
            const carId = this.getAttribute('data-id');
            deleteCar(carId);
        });
    });
}

// Update admin stats
function updateAdminStats() {
    if (!totalCars || !availableCars || !soldCars) return;
    
    const total = adminCars.length;
    const available = adminCars.filter(car => car.status === 'available').length;
    const sold = adminCars.filter(car => car.status === 'sold').length;
    
    totalCars.textContent = total;
    availableCars.textContent = available;
    soldCars.textContent = sold;
}

// Filter admin cars by status
function filterAdminCars(status) {
    let filteredCars = adminCars;
    
    if (status === 'available') {
        filteredCars = adminCars.filter(car => car.status === 'available');
    } else if (status === 'sold') {
        filteredCars = adminCars.filter(car => car.status === 'sold');
    }
    
    renderAdminCarsTable(filteredCars);
}

// Open add car form
function openAddCarForm() {
    currentEditingCar = null;
    carFormTitle.textContent = 'Add New Car';
    resetCarForm();
    carFormModal.style.display = 'block';
}

// Open edit car form
async function openEditCarForm(carId) {
    try {
        const { data, error } = await supabase
            .from('cars')
            .select('*')
            .eq('id', carId)
            .single();
        
        if (error) throw error;
        
        currentEditingCar = data;
        carFormTitle.textContent = `Edit ${data.make} ${data.model}`;
        populateCarForm(data);
        carFormModal.style.display = 'block';
    } catch (error) {
        console.error('Error loading car for edit:', error);
        alert('Error loading car details. Please try again.');
    }
}

// Close car form modal
function closeCarForm() {
    carFormModal.style.display = 'none';
    resetCarForm();
}

// Reset car form
function resetCarForm() {
    document.getElementById('carMake').value = '';
    document.getElementById('carModel').value = '';
    document.getElementById('carYear').value = '';
    document.getElementById('carPrice').value = '';
    document.getElementById('carCategory').value = 'Sedan';
    document.getElementById('carFuelType').value = 'Gasoline';
    document.getElementById('carTransmission').value = 'Automatic';
    document.getElementById('carMileage').value = '';
    document.getElementById('carSeats').value = '5';
    document.getElementById('carStatus').value = 'available';
    document.getElementById('carDescription').value = '';
    document.getElementById('carFeatures').value = '';
    uploadedCarImages = [];
    
    if (uploadedImagesContainer) {
        uploadedImagesContainer.innerHTML = '';
    }
}

// Populate car form with existing data
function populateCarForm(car) {
    document.getElementById('carMake').value = car.make;
    document.getElementById('carModel').value = car.model;
    document.getElementById('carYear').value = car.year;
    document.getElementById('carPrice').value = car.price;
    document.getElementById('carCategory').value = car.meta.category;
    document.getElementById('carFuelType').value = car.meta.fuelType;
    document.getElementById('carTransmission').value = car.meta.transmission;
    document.getElementById('carMileage').value = car.meta.mileage;
    document.getElementById('carSeats').value = car.meta.seats;
    document.getElementById('carStatus').value = car.status;
    document.getElementById('carDescription').value = car.meta.description || '';
    document.getElementById('carFeatures').value = car.meta.features ? car.meta.features.join(', ') : '';
    
    // Handle images
    uploadedCarImages = car.images || [];
    renderUploadedImages();
}

// Handle image upload
function handleImageUpload(event) {
    const files = event.target.files;
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Validate file type
        if (!file.type.startsWith('image/')) {
            alert('Please upload only image files.');
            continue;
        }
        
        // Validate file size (5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert('Image size should be less than 5MB.');
            continue;
        }
        
        // Create a preview
        const reader = new FileReader();
        reader.onload = function(e) {
            uploadedCarImages.push(e.target.result);
            renderUploadedImages();
        };
        reader.readAsDataURL(file);
    }
    
    // Reset the file input
    carImagesInput.value = '';
}

// Render uploaded images
function renderUploadedImages() {
    if (!uploadedImagesContainer) return;
    
    uploadedImagesContainer.innerHTML = '';
    
    uploadedCarImages.forEach((image, index) => {
        const imageDiv = document.createElement('div');
        imageDiv.className = 'uploaded-image';
        
        imageDiv.innerHTML = `
            <img src="${image}" alt="Car image ${index + 1}">
            <button class="remove-image" data-index="${index}">&times;</button>
        `;
        
        uploadedImagesContainer.appendChild(imageDiv);
    });
    
    // Add event listeners to remove buttons
    document.querySelectorAll('.remove-image').forEach(button => {
        button.addEventListener('click', function() {
            const index = parseInt(this.getAttribute('data-index'));
            uploadedCarImages.splice(index, 1);
            renderUploadedImages();
        });
    });
}

// Save car (add or update)
async function saveCar() {
    // Validate form
    const make = document.getElementById('carMake').value.trim();
    const model = document.getElementById('carModel').value.trim();
    const year = parseInt(document.getElementById('carYear').value);
    const price = parseFloat(document.getElementById('carPrice').value);
    const category = document.getElementById('carCategory').value;
    const fuelType = document.getElementById('carFuelType').value;
    const transmission = document.getElementById('carTransmission').value;
    const mileage = parseInt(document.getElementById('carMileage').value);
    const seats = parseInt(document.getElementById('carSeats').value);
    const status = document.getElementById('carStatus').value;
    const description = document.getElementById('carDescription').value.trim();
    const features = document.getElementById('carFeatures').value
        .split(',')
        .map(f => f.trim())
        .filter(f => f !== '');
    
    // Validation
    if (!make || !model || !year || !price || !mileage || !seats) {
        alert('Please fill in all required fields.');
        return;
    }
    
    if (year < 1990 || year > new Date().getFullYear()) {
        alert('Please enter a valid year.');
        return;
    }
    
    if (price <= 0) {
        alert('Please enter a valid price.');
        return;
    }
    
    if (mileage < 0) {
        alert('Please enter a valid mileage.');
        return;
    }
    
    if (seats < 2 || seats > 9) {
        alert('Please enter a valid number of seats (2-9).');
        return;
    }
    
    if (uploadedCarImages.length === 0) {
        alert('Please upload at least one car image.');
        return;
    }
    
    // Prepare car data
    const carData = {
        make,
        model,
        year,
        price,
        status,
        images: uploadedCarImages,
        meta: {
            category,
            fuelType,
            transmission,
            mileage,
            seats,
            features,
            description
        },
        updated_at: new Date().toISOString()
    };
    
    saveCarBtn.innerHTML = '<div class="spinner"></div> Saving...';
    saveCarBtn.disabled = true;
    
    try {
        if (currentEditingCar) {
            // Update existing car
            const { data, error } = await supabase
                .from('cars')
                .update(carData)
                .eq('id', currentEditingCar.id);
            
            if (error) throw error;
            
            alert('Car updated successfully!');
        } else {
            // Add new car
            carData.created_at = new Date().toISOString();
            carData.is_deleted = false;
            
            const { data, error } = await supabase
                .from('cars')
                .insert([carData]);
            
            if (error) throw error;
            
            alert('Car added successfully!');
        }
        
        closeCarForm();
        loadAdminCars();
    } catch (error) {
        console.error('Error saving car:', error);
        alert('Error saving car. Please try again.');
    } finally {
        saveCarBtn.innerHTML = '<i class="fas fa-save"></i> Save Car';
        saveCarBtn.disabled = false;
    }
}

// Delete car (soft delete)
async function deleteCar(carId) {
    if (!confirm('Are you sure you want to delete this car? This action cannot be undone.')) {
        return;
    }
    
    try {
        const { data, error } = await supabase
            .from('cars')
            .update({ is_deleted: true })
            .eq('id', carId);
        
        if (error) throw error;
        
        alert('Car deleted successfully!');
        loadAdminCars();
    } catch (error) {
        console.error('Error deleting car:', error);
        alert('Error deleting car. Please try again.');
    }
}

// Show admin error
function showAdminError(message) {
    if (adminCarsTable) {
        adminCarsTable.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 3rem; color: var(--danger);">
                    <i class="fas fa-exclamation-triangle" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                    <h3>Error</h3>
                    <p>${message}</p>
                    <button class="btn btn-primary" onclick="loadAdminCars()">Try Again</button>
                </td>
            </tr>
        `;
    }
}