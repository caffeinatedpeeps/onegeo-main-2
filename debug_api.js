const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config({ path: '.env.local' });

// We can't easily list models via the high-level SDK helper sometimes if the key is bad for the default endpoint.
// But let's try a direct fetch to the API endpoint to see the raw error or list.

async function checkApiKey() {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
        console.log("❌ No API Key found in .env.local");
        return;
    }
    console.log(`🔑 Using Key: ${key.substring(0, 5)}...`);

    // Try to list models via REST API directly
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
        const data = await response.json();

        if (data.error) {
            console.error("❌ API Error:", data.error.message);
        } else if (data.models) {
            console.log("✅ Available Models:");
            data.models.forEach(m => console.log(` - ${m.name}`));
        } else {
            console.log("⚠️ Unexpected response:", data);
        }
    } catch (err) {
        console.error("❌ Network Error:", err.message);
    }
}

checkApiKey();
