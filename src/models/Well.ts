import mongoose from 'mongoose';

const WellSchema = new mongoose.Schema({
    name: { type: String, required: true },
    uwi: { type: String, unique: true }, // Unique Well ID
    location: {
        lat: Number,
        lng: Number,
    },
    field: String,
    company: String,
    country: String,
    createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Well || mongoose.model('Well', WellSchema);
