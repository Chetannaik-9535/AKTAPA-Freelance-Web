import mongoose from 'mongoose';

const memberSchema = new mongoose.Schema(
  {
    membershipId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true
    },
    fatherOrHusbandName: {
      type: String,
      trim: true,
      default: '-'
    },
    dob: {
      type: Date,
      required: [true, 'Date of birth is required']
    },
    gotra: {
      type: String,
      trim: true,
      default: ''
    },
    gender: {
      type: String,
      default: 'Male'
    },
    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      default: 'O+'
    },
    photoUrl: {
      type: String,
      required: [true, 'Photo is required']
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required']
    },
    altPhone: {
      type: String,
      trim: true,
      default: ''
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: ''
    },
    aadharLast4: {
      type: String,
      default: ''
    },
    aadharNumber: {
      type: String,
      trim: true,
      default: undefined
    },
    address: {
      type: String,
      required: [true, 'Residential address is required'],
      trim: true
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true
    },
    taluk: {
      type: String,
      required: [true, 'Taluk is required'],
      trim: true
    },
    pincode: {
      type: String,
      default: '560001'
    },
    designation: {
      type: String,
      default: 'Member'
    },
    profession: {
      type: String,
      default: 'Both'
    },
    experienceYears: {
      type: Number,
      default: 5,
      min: [0, 'Experience cannot be negative']
    },
    tradition: {
      type: String,
      default: 'Trimathastha'
    },
    specialization: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['active', 'pending', 'suspended', 'rejected'],
      default: 'pending'
    },
    registrationType: {
      type: String,
      enum: ['normal', 'main_leader'],
      default: 'normal'
    },
    paymentAmount: {
      type: Number,
      default: 200
    },
    paymentCurrency: {
      type: String,
      default: 'INR'
    },
    paymentStatus: {
      type: String,
      enum: ['pending_verification', 'verified', 'rejected'],
      default: 'pending_verification'
    },
    paymentMethod: {
      type: String,
      default: 'UPI'
    },
    paymentUpiId: {
      type: String,
      default: 'AKTAPASAMITHI@kbl'
    },
    paymentOrderId: {
      type: String,
      trim: true,
      default: ''
    },
    utrNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: undefined
    },
    paymentProofUrl: {
      type: String,
      default: ''
    },
    paymentSubmittedAt: {
      type: Date,
      default: null
    },
    paymentVerifiedAt: {
      type: Date,
      default: null
    },
    paymentVerifiedBy: {
      type: String,
      default: ''
    },
    issuedDate: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Search indexing & uniqueness (ignores empty/missing Aadhar & UTR on legacy records)
memberSchema.index({ fullName: 'text', phone: 'text', membershipId: 'text' });
memberSchema.index(
  { aadharNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { aadharNumber: { $type: 'string', $gt: '' } }
  }
);
memberSchema.index(
  { utrNumber: 1 },
  {
    unique: true,
    partialFilterExpression: { utrNumber: { $type: 'string', $gt: '' } }
  }
);

const Member = mongoose.models.Member || mongoose.model('Member', memberSchema);

export default Member;
