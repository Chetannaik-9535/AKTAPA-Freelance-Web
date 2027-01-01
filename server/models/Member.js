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
    age: {
      type: Number,
      default: null,
      min: [0, 'Age cannot be negative']
    },
    nakshatra: {
      type: String,
      trim: true,
      default: ''
    },
    rashi: {
      type: String,
      trim: true,
      default: ''
    },
    veda: {
      type: String,
      trim: true,
      default: ''
    },
    sutra: {
      type: String,
      trim: true,
      default: ''
    },
    subSect: {
      type: String,
      trim: true,
      default: ''
    },
    educationalQualification: {
      type: String,
      trim: true,
      default: ''
    },
    jobDetails: {
      type: String,
      trim: true,
      default: ''
    },
    annualIncome: {
      type: String,
      trim: true,
      default: ''
    },
    bloodGroup: {
      type: String,
      trim: true,
      default: ''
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
      trim: true,
      default: ''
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
    razorpayPaymentId: {
      type: String,
      trim: true,
      default: undefined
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

// Search indexing, 50k+ roster sort/filter performance & uniqueness
memberSchema.index({ createdAt: -1 });
memberSchema.index({ district: 1, createdAt: -1 });
memberSchema.index({ status: 1, createdAt: -1 });
memberSchema.index({ phone: 1 });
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
memberSchema.index(
  { razorpayPaymentId: 1 },
  {
    unique: true,
    partialFilterExpression: { razorpayPaymentId: { $type: 'string', $gt: '' } }
  }
);

const Member = mongoose.models.Member || mongoose.model('Member', memberSchema);

export default Member;
