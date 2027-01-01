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
        allowNull: false,
        unique: true
      },
      fullName: {
        type: DataTypes.STRING(128),
        allowNull: false
      },
      fatherOrHusbandName: {
        type: DataTypes.STRING(128),
        allowNull: false
      },
      dob: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      gotra: {
        type: DataTypes.STRING(128),
        allowNull: true
      },
      gender: {
        type: DataTypes.ENUM('Male', 'Female', 'Other'),
        allowNull: false
      },
      bloodGroup: {
        type: DataTypes.ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'),
        allowNull: false
      },
      photoUrl: {
        type: DataTypes.STRING(512),
        allowNull: false
      },
      phone: {
        type: DataTypes.STRING(15),
        allowNull: false
      },
      altPhone: {
        type: DataTypes.STRING(15),
        allowNull: true
      },
      email: {
        type: DataTypes.STRING(128),
        allowNull: true
      },
      aadharLast4: {
        type: DataTypes.STRING(4),
        allowNull: true
      },
      aadharNumber: {
        type: DataTypes.STRING(12),
        allowNull: true,
        unique: true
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
        allowNull: false
      },
      pincode: {
        type: DataTypes.STRING(10),
        allowNull: false
      },
      profession: {
        type: DataTypes.ENUM('Purohit', 'Cook', 'Both'),
        allowNull: false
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
        type: DataTypes.STRING(128),
        allowNull: true
      },
      designation: {
        type: DataTypes.STRING(128),
        allowNull: true,
        defaultValue: 'Member'
      },
      registrationType: {
        type: DataTypes.ENUM('normal', 'main_leader'),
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
        type: DataTypes.ENUM('pending_verification', 'verified', 'rejected'),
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
        allowNull: true
      },
      utrNumber: {
        type: DataTypes.STRING(32),
        allowNull: true,
        unique: true
      },
      paymentProofUrl: {
        type: DataTypes.STRING(512),
        allowNull: true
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
        allowNull: true
      },
      status: {
        type: DataTypes.ENUM('active', 'pending', 'suspended', 'rejected'),
        allowNull: false,
        defaultValue: 'pending'
      },
      issuedDate: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
      }
    },
    {
      tableName: 'members',
      timestamps: true,
      indexes: [
        { unique: true, fields: ['membershipId'] },
        { unique: true, fields: ['utrNumber'] },
        { fields: ['phone'] },
        { fields: ['district'] },
        { fields: ['profession'] },
        { fields: ['status'] },
        { fields: ['paymentStatus'] }
      ]
    }
  );
};
