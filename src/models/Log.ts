import mongoose from 'mongoose';

const CurveSchema = new mongoose.Schema({
    mnemonic: String,
    unit: String,
    description: String,
});

const LogSchema = new mongoose.Schema({
    wellId: { type: mongoose.Schema.Types.ObjectId, ref: 'Well', required: true },
    s3Key: { type: String, required: true },
    originalFileName: String,
    uploadDate: { type: Date, default: Date.now },
    curves: [CurveSchema],
});

export default mongoose.models.Log || mongoose.model('Log', LogSchema);
