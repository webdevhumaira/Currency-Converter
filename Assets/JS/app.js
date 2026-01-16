// Currency Converter App with Real-Time API Integration
// API: ExchangeRate-API

const API_KEY = '609e169ff712dce8a3e197be';
const API_URL = `https://v6.exchangerate-api.com/v6/${API_KEY}/latest/`;

// Popular currencies for the table
const popularCurrencies = ['EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY', 'INR', 'BDT'];

// State management
let exchangeRates = {};
let baseCurrency = 'USD';
let savedConversions = JSON.parse(localStorage.getItem('savedConversions')) || [];
let previousRates = {};

// DOM Elements
const amountInput = $('#amount');
const fromCurrencySelect = $('#from-currency');
const toCurrencySelect = $('#to-currency');
const convertBtn = $('#convert-btn');
const swapBtn = $('#swap-currencies');
const resultContainer = $('#result-container');
const convertedAmount = $('#converted-amount');
const conversionText = $('#conversion-text');
const loading = $('#loading');
const clearAmountBtn = $('#clear-amount');
const reverseBtn = $('#reverse-conversion');
const saveBtn = $('#save-conversion');

// Initialize app
$(document).ready(function () {
    initializeCursor();
    loadCurrencies();
    loadSavedConversions();
    
    // Event listeners
    convertBtn.on('click', convertCurrency);
    swapBtn.on('click', swapCurrencies);
    clearAmountBtn.on('click', () => amountInput.val(''));
    reverseBtn.on('click', reverseConversion);
    saveBtn.on('click', saveConversion);
    
    // Convert on Enter key
    amountInput.on('keypress', function (e) {
        if (e.which === 13) convertCurrency();
    });
    
    // Auto-update rates every 60 seconds
    setInterval(() => {
        if (baseCurrency) {
            fetchExchangeRates(baseCurrency);
        }
    }, 60000);
});

// Custom Cursor
function initializeCursor() {
    const cursor = $('.cursor');
    const follower = $('.cursor-follower');

    $(document).on('mousemove', function (e) {
        cursor.css({
            left: e.clientX - 10 + 'px',
            top: e.clientY - 10 + 'px'
        });

        setTimeout(() => {
            follower.css({
                left: e.clientX - 4 + 'px',
                top: e.clientY - 4 + 'px'
            });
        }, 100);
    });

    // Hide cursor on mobile
    if (window.innerWidth <= 768) {
        cursor.hide();
        follower.hide();
        $('body').css('cursor', 'auto');
    }
}

// Load currencies from API
async function loadCurrencies() {
    try {
        loading.show();
        
        // Fetch supported currencies
        const response = await fetch(`https://v6.exchangerate-api.com/v6/${API_KEY}/codes`);
        const data = await response.json();
        
        if (data.result === 'success') {
            const currencies = data.supported_codes;
            
            // Populate dropdowns
            currencies.forEach(([code, name]) => {
                const option = `<option value="${code}">${code} - ${name}</option>`;
                fromCurrencySelect.append(option);
                toCurrencySelect.append(option);
            });
            
            // Set default values
            fromCurrencySelect.val('USD');
            toCurrencySelect.val('EUR');
            
            // Fetch initial rates
            await fetchExchangeRates('USD');
        } else {
            showError('Failed to load currencies. Please check your API key.');
        }
        
        loading.hide();
    } catch (error) {
        console.error('Error loading currencies:', error);
        showError('Failed to load currencies. Please check your internet connection.');
        loading.hide();
    }
}

// Fetch exchange rates
async function fetchExchangeRates(base) {
    try {
        const response = await fetch(API_URL + base);
        const data = await response.json();
        
        if (data.result === 'success') {
            previousRates = { ...exchangeRates };
            exchangeRates = data.conversion_rates;
            baseCurrency = base;
            updateExchangeRatesTable();
            return true;
        } else {
            showError('Failed to fetch exchange rates.');
            return false;
        }
    } catch (error) {
        console.error('Error fetching rates:', error);
        showError('Network error. Please check your connection.');
        return false;
    }
}

// Update exchange rates table
function updateExchangeRatesTable() {
    const tbody = $('#exchange-rates tbody');
    tbody.empty();
    
    popularCurrencies.forEach(currency => {
        if (exchangeRates[currency]) {
            const rate = exchangeRates[currency].toFixed(4);
            const previousRate = previousRates[currency] || rate;
            const change = ((rate - previousRate) / previousRate * 100).toFixed(2);
            const changeClass = change > 0 ? 'text-success' : change < 0 ? 'text-danger' : 'text-muted';
            const changeIcon = change > 0 ? '▲' : change < 0 ? '▼' : '—';
            
            const row = `
                <tr>
                    <td><strong>${currency}</strong></td>
                    <td>${rate}</td>
                    <td class="${changeClass}">
                        ${changeIcon} ${Math.abs(change)}%
                    </td>
                </tr>
            `;
            tbody.append(row);
        }
    });
}

// Convert currency
async function convertCurrency() {
    const amount = parseFloat(amountInput.val());
    const from = fromCurrencySelect.val();
    const to = toCurrencySelect.val();
    
    if (!amount || amount <= 0) {
        showError('Please enter a valid amount.');
        return;
    }
    
    if (from === to) {
        showError('Please select different currencies.');
        return;
    }
    
    loading.show();
    resultContainer.hide();
    
    // Fetch rates if base currency changed
    if (baseCurrency !== from) {
        await fetchExchangeRates(from);
    }
    
    // Calculate conversion
    const rate = exchangeRates[to];
    const result = (amount * rate).toFixed(2);
    
    // Display result
    convertedAmount.text(formatCurrency(result, to));
    conversionText.text(`${amount} ${from} = ${result} ${to}`);
    
    loading.hide();
    resultContainer.fadeIn();
}

// Swap currencies
function swapCurrencies() {
    const temp = fromCurrencySelect.val();
    fromCurrencySelect.val(toCurrencySelect.val());
    toCurrencySelect.val(temp);
}

// Reverse conversion
async function reverseConversion() {
    swapCurrencies();
    await convertCurrency();
}

// Save conversion
function saveConversion() {
    const amount = parseFloat(amountInput.val());
    const from = fromCurrencySelect.val();
    const to = toCurrencySelect.val();
    const result = convertedAmount.text();
    
    if (!amount || !result) {
        showError('Please convert first before saving.');
        return;
    }
    
    const conversion = {
        from,
        to,
        amount,
        result,
        date: new Date().toLocaleString()
    };
    
    savedConversions.unshift(conversion);
    
    // Keep only last 10 conversions
    if (savedConversions.length > 10) {
        savedConversions = savedConversions.slice(0, 10);
    }
    
    localStorage.setItem('savedConversions', JSON.stringify(savedConversions));
    loadSavedConversions();
    
    // Show success message
    showSuccess('Conversion saved successfully!');
}

// Load saved conversions
function loadSavedConversions() {
    const tbody = $('#saved-conversions tbody');
    tbody.empty();
    
    if (savedConversions.length === 0) {
        tbody.append('<tr><td colspan="5" class="text-center text-muted">No saved conversions yet</td></tr>');
        return;
    }
    
    savedConversions.forEach(conv => {
        const row = `
            <tr>
                <td><strong>${conv.from}</strong></td>
                <td><strong>${conv.to}</strong></td>
                <td>${conv.amount}</td>
                <td class="text-primary">${conv.result}</td>
                <td class="small text-muted">${conv.date}</td>
            </tr>
        `;
        tbody.append(row);
    });
}

// Utility functions
function formatCurrency(amount, currency) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

function showError(message) {
    alert('❌ ' + message);
}

function showSuccess(message) {
    alert('✅ ' + message);
}

// Add smooth animations
$('.converter-card, .rates-table').each(function (i) {
    $(this).css({
        'animation-delay': (i * 0.2) + 's'
    });
});