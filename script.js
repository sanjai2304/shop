import { db } from './firebase-config.js';
import { ref, push, set, update } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';

const foodFlavors = {
    'Maggie': [],
    'Sandwich': ['Cheese', 'Chicken'],
    'Chaat Items': ['Paani Puri', 'Masala Puri']
};

let selectedItem = null;
let selectedFlavor = null;
let placedOrderId = null;

const flavorSection = document.getElementById('flavor-section');
const flavorOptionsContainer = document.getElementById('flavor-options');
const orderForm = document.getElementById('order-form');
const formError = document.getElementById('form-error');
const successModal = document.getElementById('success-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const themeToggle = document.getElementById('theme-toggle');

const toggleTheme = () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    themeToggle.textContent = newTheme === 'light' ? '🌙' : '☀️';
    localStorage.setItem('nova-theme', newTheme);
};

const savedTheme = localStorage.getItem('nova-theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
themeToggle.textContent = savedTheme === 'light' ? '🌙' : '☀️';
themeToggle.addEventListener('click', toggleTheme);

document.querySelectorAll('.food-card').forEach(card => {
    card.addEventListener('click', () => {
        document.querySelectorAll('.food-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectedItem = card.getAttribute('data-item');
        selectedFlavor = null;
        renderFlavors(selectedItem);
        formError.classList.add('hidden');
    });
});

function renderFlavors(item) {
    const flavors = foodFlavors[item] || [];

    if (flavors.length === 0) {
        flavorSection.classList.add('hidden');
        selectedFlavor = 'Standard';
        formError.classList.add('hidden');
        return;
    }

    flavorSection.classList.remove('hidden');
    flavorOptionsContainer.innerHTML = '';
    flavorSection.style.animation = 'none';
    flavorSection.offsetHeight;
    flavorSection.style.animation = 'fadeIn 0.4s ease forwards';

    flavors.forEach(flavor => {
        const div = document.createElement('div');
        div.className = 'card flavor-card';
        div.textContent = flavor;
        div.addEventListener('click', () => {
            document.querySelectorAll('.flavor-card').forEach(c => c.classList.remove('selected'));
            div.classList.add('selected');
            selectedFlavor = flavor;
            formError.classList.add('hidden');
        });
        flavorOptionsContainer.appendChild(div);
    });
}

orderForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!selectedItem || !selectedFlavor) {
        formError.textContent = 'Please select an item and flavor before ordering!';
        formError.classList.remove('hidden');
        return;
    }

    const name = document.getElementById('customer-name').value.trim();
    const phone = document.getElementById('customer-phone').value.trim();
    const token = document.getElementById('token-number').value.trim();
    const submitBtn = document.getElementById('place-order-btn');

    const orderData = {
        name,
        phone,
        item: selectedItem,
        flavor: selectedFlavor,
        token,
        timestamp: Date.now(),
        status: 'Pending'
    };

    try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span>Connecting to Database...</span>';

        const ordersRef = ref(db, 'orders');
        const newOrderRef = push(ordersRef);
        placedOrderId = newOrderRef.key;

        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('TIMEOUT_ERROR')), 6000)
        );

        await Promise.race([
            set(newOrderRef, orderData),
            timeoutPromise
        ]);

        document.getElementById('feedback-section').classList.remove('hidden');
        document.getElementById('success-title').textContent = 'Order Placed Successfully!';
        document.getElementById('success-message').textContent = 'Sit tight, your food will be ready soon.';

        // Reset feedback buttons text if changed prior
        document.querySelectorAll('.feedback-btn').forEach(btn => {
            btn.innerHTML = btn.innerText.includes('Amazing') ? '🤩 Amazing' : (btn.innerText.includes('Good') ? '😊 Good' : '😕 Needs Help');
        });

        successModal.classList.remove('hidden');

        orderForm.reset();
        document.querySelectorAll('.food-card').forEach(c => c.classList.remove('selected'));
        flavorSection.classList.add('hidden');
        selectedItem = null;
        selectedFlavor = null;
    } catch (error) {
        console.error("Error:", error);
        formError.classList.remove('hidden');

        if (error.message === 'TIMEOUT_ERROR') {
            formError.textContent = "CRITICAL ERROR: No Database Found! You must create a Realtime Database in Firebase and paste your databaseURL into firebase-config.js.";
        } else {
            formError.textContent = "Error: Permission Denied. Go to Firebase -> Realtime Database -> Rules and set read and write to 'true'.";
        }

    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<span>Place Order</span>';
    }
});

closeModalBtn.addEventListener('click', () => {
    successModal.classList.add('hidden');
});

document.querySelectorAll('.feedback-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
        if (!placedOrderId) return;

        try {
            const rating = btn.getAttribute('data-rating');
            btn.innerHTML = '<span>Saving...</span>';
            const orderRef = ref(db, `orders/${placedOrderId}`);
            await update(orderRef, { feedback: rating });

            document.getElementById('feedback-section').classList.add('hidden');
            document.getElementById('success-title').textContent = 'Thank You! 💖';
            document.getElementById('success-message').textContent = 'We appreciate your feedback.';
        } catch (e) {
            console.error('Feedback error:', e);
            btn.innerHTML = 'Error';
        }
    });
});
