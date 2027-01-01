import { DataTypes } from 'sequelize';

/**
 * Sequelize Model Definition for MySQL Compatibility
 * Akhila Karnataka Trimathastha Archakara and Purohitha Kshemabhivruddhi Samiti (Regd) (AKTAPA.)
 */
export const defineMemberModel = (sequelize) => {
  return sequelize.define(
    'Member',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      membershipId: {
        type: DataTypes.STRING(64),
        allowNull: false
      },
      fullName: {
        type: DataTypes.STRING(150),
        allowNull: false
      },
      fatherOrHusbandName: {
        type: DataTypes.STRING(150),
        allowNull: true,
        defaultValue: '-'
      },
      dob: {
        type: DataTypes.DATE,
        allowNull: true
      },
      age: {
        type: DataTypes.INTEGER,
        allowNull: true
      },
      gotra: {
        type: DataTypes.STRING(128),
        allowNull: true,
        defaultValue: ''
      },
      nakshatra: {
        type: DataTypes.STRING(64),
        allowNull: true,
        defaultValue: ''
      },
      rashi: {
        type: DataTypes.STRING(64),
        allowNull: true,
        defaultValue: ''
      },
      veda: {
        type: DataTypes.STRING(64),
        allowNull: true,
        defaultValue: ''
      },
      sutra: {
        type: DataTypes.STRING(128),
        allowNull: true,
        defaultValue: ''
      },
      subSect: {
        type: DataTypes.STRING(64),
        allowNull: true,
        defaultValue: ''
      },
      educationalQualification: {
        type: DataTypes.STRING(191),
        allowNull: true,
        defaultValue: ''
      },
      jobDetails: {
        type: DataTypes.STRING(191),
        allowNull: true,
        defaultValue: ''
      },
      annualIncome: {
        type: DataTypes.STRING(64),
        allowNull: true,
        defaultValue: ''
      },
      gender: {
        type: DataTypes.STRING(32),
        allowNull: true,
        defaultValue: 'Male'
      },
      bloodGroup: {
        type: DataTypes.STRING(16),
        allowNull: true,
        defaultValue: ''
      },
      photoUrl: {
        type: DataTypes.STRING(512),
        allowNull: false
      },
      phone: {
        type: DataTypes.STRING(20),
        allowNull: false
      },
      altPhone: {
        type: DataTypes.STRING(20),
        allowNull: true,
        defaultValue: ''
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: true,
        defaultValue: ''
      },
      aadharLast4: {
        type: DataTypes.STRING(4),
        allowNull: true,
        defaultValue: ''
      },
      aadharNumber: {
        type: DataTypes.STRING(12),
        allowNull: true
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      district: {
        type: DataTypes.STRING(64),
        allowNull: false
      },
      taluk: {
        type: DataTypes.STRING(64),
        allowNull: true,
        defaultValue: ''
      },
      pincode: {
        type: DataTypes.STRING(10),
        allowNull: true,
        defaultValue: '560001'
      },
      profession: {
        type: DataTypes.STRING(64),
        allowNull: true,
        defaultValue: 'Both'
      },
      experienceYears: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      tradition: {
        type: DataTypes.STRING(64),
        allowNull: true,
        defaultValue: 'Trimathastha'
      },
      specialization: {
        type: DataTypes.STRING(191),
        allowNull: true,
        defaultValue: ''
      },
      designation: {
        type: DataTypes.STRING(150),
        allowNull: true,
        defaultValue: 'Member'
      },
      registrationType: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: 'normal'
      },
      paymentAmount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 200
      },
      paymentCurrency: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: 'INR'
      },
      paymentStatus: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: 'pending_verification'
      },
      paymentMethod: {
        type: DataTypes.STRING(32),
        allowNull: true,
        defaultValue: 'UPI'
      },
      paymentUpiId: {
        type: DataTypes.STRING(128),
        allowNull: true,
        defaultValue: 'AKTAPASAMITHI@kbl'
      },
      paymentOrderId: {
        type: DataTypes.STRING(64),
        allowNull: true,
        defaultValue: ''
      },
      razorpayPaymentId: {
        type: DataTypes.STRING(64),
        allowNull: true
      },
      utrNumber: {
        type: DataTypes.STRING(32),
        allowNull: true
      },
      paymentProofUrl: {
        type: DataTypes.STRING(512),
        allowNull: true,
        defaultValue: ''
      },
      paymentSubmittedAt: {
        type: DataTypes.DATE,
        allowNull: true
      },
      paymentVerifiedAt: {
        type: DataTypes.DATE,
        allowNull: true
      },
      paymentVerifiedBy: {
        type: DataTypes.STRING(128),
        allowNull: true,
        defaultValue: ''
      },
      status: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: 'pending'
      },
      isVolunteer: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      issuedDate: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
      }
    },
    {
      tableName: 'members',
      timestamps: true,
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
      indexes: [
        { unique: true, fields: ['membershipId'] },
        { unique: true, fields: ['aadharNumber'] },
        { unique: true, fields: ['utrNumber'] },
        { unique: true, fields: ['razorpayPaymentId'] },
        { fields: ['createdAt'] },
        { fields: ['district', 'createdAt'] },
        { fields: ['status', 'createdAt'] },
        { fields: ['phone'] },
        { fields: ['profession'] },
        { fields: ['paymentStatus'] }
      ]
    }
  );
};

/**
 * Persistent MySQL storage for pending & completed Razorpay checkout sessions
 */
export const defineCheckoutSessionModel = (sequelize) => {
  return sequelize.define(
    'CheckoutSession',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      orderId: {
        type: DataTypes.STRING(64),
        allowNull: false
      },
      razorpayOrderId: {
        type: DataTypes.STRING(64),
        allowNull: true
      },
      signature: {
        type: DataTypes.STRING(128),
        allowNull: false
      },
      feeAmount: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 200
      },
      amountPaise: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 20000
      },
      currency: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: 'INR'
      },
      registrationType: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: 'normal'
      },
      cleanAadhar: {
        type: DataTypes.STRING(12),
        allowNull: false
      },
      expiresAt: {
        type: DataTypes.BIGINT,
        allowNull: false
      },
      used: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      membershipId: {
        type: DataTypes.STRING(64),
        allowNull: true
      },
      razorpayPaymentId: {
        type: DataTypes.STRING(64),
        allowNull: true
      },
      utrNumber: {
        type: DataTypes.STRING(32),
        allowNull: true
      },
      completedAt: {
        type: DataTypes.BIGINT,
        allowNull: true
      },
      lastFailureJson: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      memberDraftJson: {
        type: DataTypes.TEXT('long'),
        allowNull: false
      }
    },
    {
      tableName: 'checkout_sessions',
      timestamps: true,
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
      indexes: [
        { unique: true, fields: ['orderId'] },
        { fields: ['razorpayOrderId'] },
        { fields: ['expiresAt'] }
      ]
    }
  );
};
