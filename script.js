// Initialize EmailJS
(function() {
    emailjs.init("HnKl89FECufWCGrDO");
})();

let cart = [];
const STORAGE_KEY = 'alma_cart_v1';

// On Load
document.addEventListener('DOMContentLoaded', () => {
    loadCart();
    initWilayas();
    updateUI();
    
    // Scroll progress listener
    window.onscroll = function() { updateProgressBar() };
});

function updateProgressBar() {
    var winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    var height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    var scrolled = (winScroll / height) * 100;
    document.getElementById("myBar").style.width = scrolled + "%";
}

// Cart Management
function loadCart() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try {
            cart = JSON.parse(saved);
        } catch(e) {
            cart = [];
        }
    }
}

function saveCart() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
}

function addToCart(btn) {
    const card = btn.closest('.product-card');
    const name = card.querySelector('.p-name').textContent;
    const activeSize = card.querySelector('.size-btn.active');
    
    if (!activeSize) {
        showToast('يرجى اختيار المقاس أولاً', 'error');
        return;
    }
    
    const item = {
        id: Date.now(),
        name: name,
        size: activeSize.textContent,
        price: 6200
    };
    
    cart.push(item);
    saveCart();
    updateUI();
    showToast(`تمت إضافة ${name} إلى السلة`, 'success');
}

function removeFromCart(id) {
    cart = cart.filter(i => i.id !== id);
    saveCart();
    updateUI();
    renderCartItems();
}

function updateUI() {
    const count = cart.length;
    document.getElementById('cartCount').textContent = count;
    document.getElementById('floatCount').textContent = count;
    
    const floatBtn = document.getElementById('floatingCart');
    floatBtn.style.display = count > 0 ? 'flex' : 'none';
}

function selectSize(btn) {
    const parent = btn.parentElement;
    parent.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
}

// Modal Logic
function openOrderModal() {
    if (cart.length === 0) {
        showToast('السلة فارغة، يرجى إضافة منتجات أولاً', 'info');
        return;
    }
    document.getElementById('orderModal').style.display = 'block';
    document.body.style.overflow = 'hidden';
    renderCartItems();
    updateSummary();
}

function closeModal() {
    document.getElementById('orderModal').style.display = 'none';
    document.body.style.overflow = 'auto';
}

function renderCartItems() {
    const container = document.getElementById('cartItemsList');
    container.innerHTML = '';
    
    cart.forEach(item => {
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <div class="item-info">
                <strong>${item.name}</strong> - مقاس ${item.size}
            </div>
            <button class="btn-delete" onclick="removeFromCart(${item.id})">حذف</button>
        `;
        container.appendChild(div);
    });
}

function updateSummary() {
    const qty = cart.length;
    let productTotal = qty * 6200;
    
    // Apply discount for 2 pieces
    if (qty === 2) {
        productTotal = 12000;
    } else if (qty > 2) {
        // Simple logic for more than 2: pairs get discount, rest are full price
        const pairs = Math.floor(qty / 2);
        const singles = qty % 2;
        productTotal = (pairs * 12000) + (singles * 6200);
    }

    const deliveryVal = document.querySelector('input[name="delivery"]:checked')?.value || 0;
    const deliveryCost = parseInt(deliveryVal);
    
    document.getElementById('productTotal').textContent = `${productTotal} دج`;
    document.getElementById('deliveryCost').textContent = `${deliveryCost} دج`;
    document.getElementById('grandTotal').textContent = `${productTotal + deliveryCost} دج`;
}

function updateDeliveryCost() {
    updateSummary();
}

// Wilaya & Baladiya
function initWilayas() {
    const select = document.getElementById('wilaya');
    if (!select) return;
    
    wilayasList.forEach(w => {
        const opt = document.createElement('option');
        opt.value = w;
        opt.textContent = w;
        select.appendChild(opt);
    });
}

function updateBaladiyas() {
    const wilayaName = document.getElementById('wilaya').value;
    const baladiyaSelect = document.getElementById('baladiya');
    baladiyaSelect.innerHTML = '<option value="">اختر البلدية</option>';
    
    if (!wilayaName) return;
    
    const data = wilayaToBaladiyas.find(w => w.name === wilayaName);
    if (data) {
        data.municipalities.forEach(m => {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m;
            baladiyaSelect.appendChild(opt);
        });
    }
}

// Form Submission
async function handleOrderSubmit(e) {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submitBtn');
    const deliveryType = document.querySelector('input[name="delivery"]:checked');
    
    if (!deliveryType) {
        showToast('يرجى اختيار نوع التوصيل', 'error');
        return;
    }

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري إرسال الطلب...';

    const qty = cart.length;
    const productTotal = parseInt(document.getElementById('productTotal').textContent);
    const deliveryCost = parseInt(deliveryType.value);
    const totalPrice = productTotal + deliveryCost;
    
    const itemsString = cart.map(i => `${i.name} (${i.size})`).join(' + ');

    const params = {
        name: document.getElementById('fullName').value,
        phone: document.getElementById('phone').value,
        wilaya: document.getElementById('wilaya').value,
        commune: document.getElementById('baladiya').value,
        address: document.getElementById('address').value,
        quantity: qty,
        delivery_type: deliveryType.value === '500' ? 'توصيل للمكتب' : 'توصيل للمنزل',
        total_price: totalPrice,
        products: itemsString,
        time: new Date().toLocaleString('ar-DZ')
    };

    try {
        await emailjs.send('service_3ieuj43', 'template_1tj8x57', params);
        showToast('تم إرسال طلبك بنجاح! سنتصل بك قريباً', 'success');
        cart = [];
        saveCart();
        updateUI();
        closeModal();
        e.target.reset();
    } catch (err) {
        console.error(err);
        showToast('حدث خطأ في الإرسال، يرجى المحاولة لاحقاً', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-check-circle"></i> تأكيد الطلب الآن';
    }
}

// Toast System
function showToast(msg, type = 'info') {
    const toast = document.createElement('div');
    toast.style.position = 'fixed';
    toast.style.bottom = '100px';
    toast.style.left = '50%';
    toast.style.transform = 'translateX(-50%)';
    toast.style.padding = '15px 30px';
    toast.style.borderRadius = '50px';
    toast.style.color = 'white';
    toast.style.zIndex = '10000';
    toast.style.fontWeight = '700';
    toast.style.boxShadow = '0 10px 30px rgba(0,0,0,0.2)';
    toast.style.animation = 'slideIn 0.3s ease-out';
    
    if (type === 'success') toast.style.background = '#28a745';
    else if (type === 'error') toast.style.background = '#dc3545';
    else toast.style.background = '#000983';
    
    toast.textContent = msg;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = '0.3s';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Close modal on outside click
window.onclick = function(event) {
    const modal = document.getElementById('orderModal');
    if (event.target == modal) {
        closeModal();
    }
}
