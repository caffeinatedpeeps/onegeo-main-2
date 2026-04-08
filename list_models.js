const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config({ path: '.env.local' });

async function listModels() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // Note: genAI.getGenerativeModel is for inference. 
    // To list models, we might need to rely on the underlying API or just try a standard one.
    // The SDK doesn't always expose listModels directly in the main class easily in standard usage 
    // without model manager, but let's try a simple generation test with 'gemini-pro' vs 'gemini-1.5-flash'

    const modelsToTest = ["gemini-1.5-flash", "gemini-1.5-flash-latest", "gemini-1.5-pro", "gemini-pro", "gemini-1.0-pro"];

    console.log("Testing model availability...");

    for (const modelName of modelsToTest) {
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Hello");
            const response = await result.response;
            console.log(`✅ ${modelName}: Success`);
        } catch (error) {
            console.log(`❌ ${modelName}: Failed - ${error.message.split('\n')[0]}`);
        }
    }
}

listModels();
