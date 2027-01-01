import React, { useState, useRef, useEffect, useId } from 'react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Download, Printer, Share2, Award, Search, ExternalLink, Loader2,
  MapPin, Phone, Mail, ShieldCheck, User, Lock, Clock
} from 'lucide-react';
import {
  cr80MaroonFrameStyle,
  CardOmWatermark,
  EmblemGoldHalo,
  LotusDivider
} from './SacredCardDecor';
import { toast } from 'sonner';
import { ORG_DETAILS } from '../constants/translations';
import { getFullPhotoUrl } from '../services/api';
import api from '../services/api';

const CARD_WIDTH = 356;
const CARD_HEIGHT = 480;

const PendingVerificationVeil = ({ amount }) => (
  <div className="absolute inset-0 z-30 rounded-[16px] bg-black/45 backdrop-blur-[1.5px] flex items-center justify-center p-4 pointer-events-none no-print">
    <div className="bg-amber-950/95 border-2 border-gold-400 rounded-xl px-4 py-3 text-center text-white shadow-xl -rotate-6">
      <Lock className="w-6 h-6 text-gold-400 mx-auto mb-1" />
      <p className="font-kannada bilingual-mixed-text text-xs font-extrabold text-amber-200">
        ಪಾವತಿ ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ / Pending Verification
      </p>
      <p className="font-kannada bilingual-mixed-text text-[10px] text-amber-100 mt-0.5">
        ₹{amount ?? 200} ಅನುಮೋದನೆ ಅಗತ್ಯವಿದೆ / Approval Required to Print
      </p>
    </div>
  </div>
);

// Center Semi-Transparent Hindu Spiritual Mandala + Organization Logo Watermark
const CenterMandalaLogoWatermark = () => {
  const uid = useId().replace(/:/g, '');
  const gradId = `cardMandalaGrad-${uid}`;
  const petals12 = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  const petals8 = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <div
      className="pointer-events-none absolute inset-0 flex items-center justify-center z-[2]"
      aria-hidden="true"
    >
      <div className="relative w-[176px] h-[176px] flex items-center justify-center">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 240 240"
          className="w-full h-full"
          style={{ opacity: 0.06 }}
        >
          <defs>
            <radialGradient id={gradId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.45" />
              <stop offset="65%" stopColor="#6B0D14" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#52080E" stopOpacity="0.2" />
            </radialGradient>
          </defs>
          <g transform="translate(120, 120)">
            <circle r="114" fill="none" stroke="#B8860B" strokeWidth="1.4" strokeDasharray="3 4" />
            <circle r="104" fill="none" stroke="#6B0D14" strokeWidth="1.2" />
            {petals12.map((ang) => (
              <g key={`m12-${ang}`} transform={`rotate(${ang})`}>
                <path
                  d="M0,-106 C12,-84 12,-64 0,-48 C-12,-64 -12,-84 0,-106 Z"
                  fill={`url(#${gradId})`}
                  stroke="#946507"
                  strokeWidth="0.9"
                />
              </g>
            ))}
            {petals8.map((ang) => (
              <g key={`m8-${ang}`} transform={`rotate(${ang + 22.5})`}>
                <path
                  d="M0,-76 C13,-58 13,-40 0,-24 C-13,-40 -13,-58 0,-76 Z"
                  fill="#D4AF37"
                  fillOpacity="0.25"
                  stroke="#6B0D14"
                  strokeWidth="0.9"
                />
              </g>
            ))}
            <polygon points="0,-58 50,29 -50,29" fill="none" stroke="#6B0D14" strokeWidth="1.1" />
            <polygon points="0,58 50,-29 -50,-29" fill="none" stroke="#6B0D14" strokeWidth="1.1" />
            <circle r="36" fill="#FCF6E6" stroke="#B8860B" strokeWidth="1.5" />
          </g>
        </svg>
        <img
          src="/assets/logo.jpeg"
          alt=""
          className="absolute w-[44px] h-[44px] rounded-full object-cover border border-[#B8860B]"
          style={{ opacity: 0.05 }}
        />
      </div>
    </div>
  );
};

// Ornate Golden Scroll / Lotus-Vine Curl flanking Pointed Ribbon Tips (SVG-native flip for html2canvas)
const RibbonFlourish = ({ mirror = false }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 28 24"
    className="w-[16px] h-[14px] shrink-0 pointer-events-none"
    fill="none"
    aria-hidden="true"
  >
    <g transform={mirror ? 'translate(28, 0) scale(-1, 1)' : undefined}>
      <path
        d="M26 12 C21 12, 18 6, 12 6 C7 6, 4 9, 6 12 C7.5 14.5, 11.5 13.5, 11 10.5 C10.6 8.8, 8.5 8.8, 8.2 10"
        stroke="#C8922A"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M26 12 C20 12, 17 18, 11 18 C6.5 18, 4.5 15.5, 6 13.5"
        stroke="#E2CA52"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="22.5" cy="12" r="1.6" fill="#E2CA52" stroke="#946507" strokeWidth="0.6" />
      <circle cx="15" cy="12" r="1.1" fill="#C8922A" />
    </g>
  </svg>
);

// Pointed SVG Ribbon Banner matching Registration Form Maroon & Gold Palette
const PointedRibbon = ({ title, textSizeClass = 'text-[8.2px]' }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `ribbonMaroonGrad-${uid}`;

  return (
    <div className="relative flex items-center justify-center gap-0.5 w-full">
      <RibbonFlourish />
      <div className="relative flex-1 max-w-[266px] h-[26px] flex items-center justify-center px-3">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 280 28"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#52080E" />
              <stop offset="50%" stopColor="#800A10" />
              <stop offset="100%" stopColor="#52080E" />
            </linearGradient>
          </defs>
          <polygon
            points="11,1.5 269,1.5 279,14 269,26.5 11,26.5 1,14"
            fill={`url(#${gradId})`}
            stroke="#D4AF37"
            strokeWidth="1.6"
          />
          <polygon
            points="13,4 267,4 275,14 267,24 13,24 5,14"
            fill="none"
            stroke="#F5EAB4"
            strokeOpacity="0.5"
            strokeWidth="0.7"
          />
        </svg>
        <div className="relative z-10 flex items-center justify-center gap-1.5 h-full pb-[4px]">
          <span className="text-[#E2CA52] text-[8px] leading-[1.3]">◆</span>
          <span className={`font-kannada bilingual-mixed-text font-bold text-[#FFFDF5] leading-[1.3] whitespace-nowrap ${textSizeClass}`}>
            {title}
          </span>
          <span className="text-[#E2CA52] text-[8px] leading-[1.3]">◆</span>
        </div>
      </div>
      <RibbonFlourish mirror />
    </div>
  );
};

// Shared Portrait Card Shell (356×480px) with Clean Solid Maroon Border & Double Gold Inner Frame
const SacredPortraitCardShell = ({ cardRef, id, children }) => (
  <div
    ref={cardRef}
    id={id}
    className="id-card-cr80-portrait w-[356px] h-[480px] rounded-[16px] p-[16px] shadow-2xl relative select-none flex flex-col overflow-hidden shrink-0"
    style={cr80MaroonFrameStyle}
  >
    {/* Clean Inner Metallic Gold Frame over Warm Ivory/Cream Parchment */}
    <div className="w-full h-full rounded-[10px] border-[2px] border-[#C8922A] relative z-[3] flex flex-col overflow-hidden bg-[#FCF6E6]">
      <CardOmWatermark />
      <div className="pointer-events-none absolute inset-[3px] rounded-[7px] border border-[#E2CA52]/75 z-10" />
      <CenterMandalaLogoWatermark />

      {children}
    </div>
  </div>
);

const DigitalIdCard = ({ initialMember = null }) => {
  const [member, setMember] = useState(initialMember);
  const [searchId, setSearchId] = useState('');
  const [searching, setSearching] = useState(false);
  const [cardSide, setCardSide] = useState('front'); // 'front' | 'back' | 'both'
  const [downloading, setDownloading] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [cardScale, setCardScale] = useState(1);

  const frontCardRef = useRef(null);
  const backCardRef = useRef(null);
  const viewportMeasureRef = useRef(null);

  // Sync member when initialMember prop updates (e.g. Admin modal selection)
  useEffect(() => {
    setMember(initialMember);
  }, [initialMember]);

  // Default active member with realistic institutional details
  const activeMember = member || {
    membershipId: 'AKTAPA000001',
    fullName: 'ಡಾ. ಜೆ ಶ್ರೀನಿವಾಸ ಮೂರ್ತಿ (Dr. J Sreenivasa Murthy)',
    fatherOrHusbandName: 'ರಾಮಕೃಷ್ಣ ಶರ್ಮ (Ramakrishna Sharma)',
    dob: '1976-06-18',
    gender: 'Male',
    bloodGroup: 'B+',
    photoUrl: '/assets/bearer1.jpeg',
    phone: '9880644409',
    altPhone: '7975678005',
    district: 'Bengaluru',
    taluk: 'Bengaluru South',
    profession: 'Both',
    designation: 'Founder State President - Number One',
    tradition: 'Traditional',
    specialization: 'Archaka & Purohita Seva',
    status: 'active',
    issuedDate: '2026-04-01'
  };

  // Reset image error flag whenever member or photoUrl changes
  useEffect(() => {
    setPhotoFailed(false);
  }, [activeMember.photoUrl, activeMember.membershipId]);

  // Measure available width so mobile viewports scale the 356×480px card cleanly via CSS transform
  useEffect(() => {
    const updateScale = () => {
      const container = viewportMeasureRef.current;
      const measured = container
        ? container.clientWidth
        : Math.max(260, window.innerWidth - 32);
      const nextScale = Math.min(1, Math.max(0.65, measured / CARD_WIDTH));
      setCardScale(Number(nextScale.toFixed(4)));
    };

    updateScale();
    if (typeof ResizeObserver !== 'undefined' && viewportMeasureRef.current) {
      const observer = new ResizeObserver(updateScale);
      observer.observe(viewportMeasureRef.current);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  // Lookup member by ID or Phone
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchId.trim()) {
      toast.error('ದಯವಿಟ್ಟು ಸದಸ್ಯತ್ವ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ / Please enter Membership ID');
      return;
    }

    try {
      setSearching(true);
      const res = await api.get(`/members/${encodeURIComponent(searchId.trim())}`);
      if (res.data && res.data.success) {
        setMember(res.data.member);
        toast.success('ಸದಸ್ಯರ ಐಡಿ ಕಾರ್ಡ್ ಯಶಸ್ವಿಯಾಗಿ ಲೋಡ್ ಆಗಿದೆ / ID card loaded!');
      } else {
        toast.error('ಸದಸ್ಯರು ಕಂಡುಬಂದಿಲ್ಲ / Member not found');
      }
    } catch (err) {
      toast.error('ಸದಸ್ಯತ್ವ ಸಂಖ್ಯೆ ದತ್ತಸಂಚಯದಲ್ಲಿ ಕಂಡುಬಂದಿಲ್ಲ / Membership ID not found');
    } finally {
      setSearching(false);
    }
  };

  const verificationUrl = `${window.location.origin}/?verify=${encodeURIComponent(activeMember.membershipId)}`;
  const photoSrc = activeMember.photoUrl ? getFullPhotoUrl(activeMember.photoUrl) : '';
  const needsCorsAttr = Boolean(
    photoSrc && (photoSrc.startsWith('http://') || photoSrc.startsWith('https://'))
  );
  const designationText =
    activeMember.designation ||
    (activeMember.profession === 'Purohit'
      ? 'ಅರ್ಚಕರು / ಪುರೋಹಿತರು'
      : activeMember.profession === 'Cook'
        ? 'ಪಾಕ ಪ್ರವೀಣರು'
        : 'ಪುರೋಹಿತರು & ಪಾಕ ಪ್ರವೀಣರು');

  const isPaymentLocked =
    activeMember.status === 'pending' ||
    activeMember.status === 'rejected' ||
    activeMember.status === 'suspended' ||
    activeMember.paymentStatus === 'pending_verification' ||
    activeMember.paymentStatus === 'rejected';

  // Capture exact 356×480 card at 300+ DPI (scale: 3 -> 1068×1440px, ~502 DPI on 54mm card) regardless of active tab or mobile scaling
  const captureCardCanvas = async (elementToCapture, { backgroundColor = null, scale = 3 } = {}) => {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    return html2canvas(elementToCapture, {
      scale,
      useCORS: true,
      allowTaint: false,
      backgroundColor,
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      scrollX: 0,
      scrollY: 0,
      onclone: (clonedDoc, clonedEl) => {
        const scaleBoxes = clonedDoc.querySelectorAll('.id-card-scale-box');
        scaleBoxes.forEach((box) => {
          box.style.width = `${CARD_WIDTH}px`;
          box.style.height = `${CARD_HEIGHT}px`;
        });
        const scaleInners = clonedDoc.querySelectorAll('.id-card-scale-inner');
        scaleInners.forEach((inner) => {
          inner.style.transform = 'none';
        });
        const offscreenHosts = clonedDoc.querySelectorAll('.id-card-offscreen');
        offscreenHosts.forEach((host) => {
          host.style.position = 'absolute';
          host.style.left = '0px';
          host.style.top = '0px';
          host.style.zIndex = '99999';
          host.style.visibility = 'visible';
          host.style.opacity = '1';
        });
        if (clonedEl) {
          clonedEl.style.width = `${CARD_WIDTH}px`;
          clonedEl.style.height = `${CARD_HEIGHT}px`;
          clonedEl.style.transform = 'none';
        }
      }
    });
  };

  // Download High-Resolution PNG via Blob URL (Locked until ₹200 payment is verified)
  const handleDownloadPNG = async (targetSide = cardSide) => {
    if (isPaymentLocked) {
      toast.error('₹200 ಪಾವತಿ ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ / ID Card download unlocks after Admin verifies your ₹200 payment.');
      return;
    }
    try {
      setDownloading(true);
      toast.info('ಚಿತ್ರವನ್ನು ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ... / Generating High-Res PNG...');

      const resolvedSide = targetSide === 'back' ? 'back' : 'front';
      const elementToCapture = resolvedSide === 'back' ? backCardRef.current : frontCardRef.current;
      if (!elementToCapture) return;

      const canvas = await captureCardCanvas(elementToCapture, { backgroundColor: null, scale: 3 });
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob(
          (result) => (result ? resolve(result) : reject(new Error('PNG encoding failed'))),
          'image/png'
        );
      });

      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = `AKTAPA_ID_${activeMember.membershipId.replace(/\//g, '_')}_${resolvedSide.toUpperCase()}.png`;
      link.href = blobUrl;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);

      toast.success('PNG ಚಿತ್ರ ಯಶಸ್ವಿಯಾಗಿ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ! / PNG Downloaded successfully!');
    } catch (err) {
      console.error('PNG error:', err);
      toast.error('ಚಿತ್ರ ಡೌನ್‌ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ / Failed to generate PNG');
    } finally {
      setDownloading(false);
    }
  };

  // Download Compact Print-Ready Portrait PDF matching exact card proportions (54mm width, 500+ DPI)
  const handleDownloadPDF = async () => {
    if (isPaymentLocked) {
      toast.error('₹200 ಪಾವತಿ ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ / PDF download unlocks after Admin verifies your ₹200 payment.');
      return;
    }
    try {
      setDownloading(true);
      toast.info('ಮುದ್ರಣಕ್ಕೆ ಸಿದ್ಧವಾದ PDF ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ... / Preparing Print-Ready PVC PDF...');

      if (!frontCardRef.current || !backCardRef.current) return;

      const frontCanvas = await captureCardCanvas(frontCardRef.current, { backgroundColor: '#FFFFFF', scale: 3 });
      const frontImg = frontCanvas.toDataURL('image/jpeg', 0.94);

      const backCanvas = await captureCardCanvas(backCardRef.current, { backgroundColor: '#FFFFFF', scale: 3 });
      const backImg = backCanvas.toDataURL('image/jpeg', 0.94);

      const pdfWidth = 54;
      const pdfHeight = Number(((CARD_HEIGHT / CARD_WIDTH) * pdfWidth).toFixed(2));
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [pdfWidth, pdfHeight],
        compress: true
      });

      // Page 1: Front
      pdf.addImage(frontImg, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');

      // Page 2: Back
      pdf.addPage([pdfWidth, pdfHeight], 'portrait');
      pdf.addImage(backImg, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');

      pdf.save(`AKTAPA_PVC_${activeMember.membershipId.replace(/\//g, '_')}.pdf`);
      toast.success('PVC ಪ್ರಿಂಟ್ PDF ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ! / Print-ready PDF downloaded!');
    } catch (err) {
      console.error('PDF error:', err);
      toast.error('PDF ತಯಾರಿಕೆಯಲ್ಲಿ ದೋಷ ಕಂಡುಬಂದಿದೆ / Failed to generate PDF');
    } finally {
      setDownloading(false);
    }
  };

  // Direct Browser Print
  const handlePrint = () => {
    if (isPaymentLocked) {
      toast.error('₹200 ಪಾವತಿ ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ / Printing unlocks after Admin verifies your ₹200 payment.');
      return;
    }
    window.print();
  };

  // WhatsApp Share
  const handleWhatsAppShare = () => {
    if (isPaymentLocked) {
      toast.error('₹200 ಪಾವತಿ ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ / Sharing unlocks after Admin verifies your ₹200 payment.');
      return;
    }
    const text = `🕉️ *${ORG_DETAILS.nameKn}*\n*${ORG_DETAILS.nameEn}*\n\nನನ್ನ ಅಧಿಕೃತ ಸದಸ್ಯತ್ವ ಗುರುತಿನ ಸಂಖ್ಯೆ: *${activeMember.membershipId}*\nಹೆಸರು: ${activeMember.fullName}\nಜಿಲ್ಲೆ: ${activeMember.district}\n\nಆನ್‌ಲೈನ್ ಪರಿಶೀಲನಾ ಲಿಂಕ್:\n${verificationUrl}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const scaledBoxStyle = {
    width: `${Math.round(CARD_WIDTH * cardScale)}px`,
    height: `${Math.round(CARD_HEIGHT * cardScale)}px`
  };

  const scaledInnerStyle = {
    width: `${CARD_WIDTH}px`,
    height: `${CARD_HEIGHT}px`,
    transform: cardScale < 1 ? `scale(${cardScale})` : 'none',
    transformOrigin: 'top left'
  };

  const isFrontVisible = cardSide === 'front' || cardSide === 'both';
  const isBackVisible = cardSide === 'back' || cardSide === 'both';

  // Render Front Card Inner Content
  const renderFrontCard = () => (
    <SacredPortraitCardShell cardRef={frontCardRef} id="aktapa-card-front">
      {/* 1. TOP CENTER: Circular AKTAPA Emblem with Gold Halo & Header Block */}
      <div className="text-center relative z-10 pt-[6px] px-[10px]">
        <div className="relative w-[58px] h-[58px] mx-auto mb-[1px] flex items-center justify-center">
          <EmblemGoldHalo sizeClass="w-[58px] h-[58px]" />
          <div className="relative z-10 w-[44px] h-[44px] rounded-full p-[1.8px] bg-gradient-to-tr from-[#946507] via-[#FAF5DA] to-[#6B0D14] shadow-sm flex items-center justify-center">
            <img
              src="/assets/logo.jpeg"
              alt="AKTAPA Emblem"
              className="w-full h-full object-cover rounded-full bg-white border border-[#B8860B]/40 block"
            />
          </div>
        </div>

        {/* Kannada Title */}
        <h3 className="font-kannada font-bold text-[11px] text-[#52080E] leading-[1.24] px-[8px]">
          {ORG_DETAILS.nameKn}
        </h3>

        {/* English Title */}
        <p className="font-serif font-bold text-[7.8px] text-slate-900 tracking-[0.01em] leading-[1.2] mt-[2px] px-1">
          {ORG_DETAILS.nameEn}
        </p>

        {/* Registration No (Kannada & English) */}
        <p className="font-kannada bilingual-mixed-text font-bold text-[7.8px] text-[#800000] leading-[1.2] mt-[2px]">
          ನೋಂದಣಿ ಸಂಖ್ಯೆ / Reg. No: NGB-4-00747-2025-26
        </p>

        {/* Pointed Maroon & Gold Banner Ribbon (Kannada & English) */}
        <div className="mt-[4px]">
          <PointedRibbon title="ಸದಸ್ಯತ್ವ ಗುರುತಿನ ಚೀಟಿ / Member Identity Card" textSizeClass="text-[7.6px]" />
        </div>
      </div>

      {/* 2. MIDDLE 2-COLUMN MEMBER SECTION */}
      <div className="flex items-center gap-[9px] relative z-10 px-[10px] py-[3px] my-auto">
        {/* Left (~34%): Double Beveled Metallic Gold Portrait Frame (3:4) */}
        <div className="w-[34%] flex-shrink-0 flex justify-center">
          <div
            className="w-[96px] aspect-[3/4] rounded-[7px] p-[3px] shadow-md"
            style={{
              background: 'linear-gradient(135deg, #F5EAB4 0%, #D4AF37 32%, #946507 68%, #E2CA52 100%)'
            }}
          >
            <div className="w-full h-full rounded-[5px] p-[2px] bg-[#FCF6E6] border border-[#946507]/75">
              <div className="w-full h-full rounded-[3px] overflow-hidden bg-[#F8F6ED] flex items-center justify-center">
                {photoSrc && !photoFailed ? (
                  <img
                    key={photoSrc}
                    src={photoSrc}
                    alt=""
                    crossOrigin={needsCorsAttr ? 'anonymous' : undefined}
                    onError={() => setPhotoFailed(true)}
                    className="w-full h-full object-cover object-top block"
                  />
                ) : (
                  <div
                    className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#FAF5DA] to-[#F0EBDA] text-[#6B0D14]/70"
                    aria-label="Member photo unavailable"
                  >
                    <User className="w-10 h-10 stroke-[1.5]" />
                    <span className="font-kannada bilingual-mixed-text text-[7px] font-bold mt-1 text-[#52080E]/80 text-center px-1">
                      ಭಾವಚಿತ್ರ / Photo
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right (~66%): Clean Vertical Bilingual Key-Value Stack */}
        <div className="w-[66%] min-w-0 text-left space-y-[3px]">
          {/* NAME */}
          <div>
            <span className="font-kannada bilingual-mixed-text text-[7.6px] font-bold text-[#6B0D14] block leading-tight mb-[1px]">
              ಹೆಸರು / Name
            </span>
            <p className="font-kannada bilingual-mixed-text font-bold text-[11px] text-[#111827] leading-[1.2] break-words">
              {activeMember.fullName}
            </p>
          </div>

          {/* DESIGNATION */}
          <div>
            <span className="font-kannada bilingual-mixed-text text-[7.6px] font-bold text-[#6B0D14] block leading-tight mb-[1px]">
              ಹುದ್ದೆ / Designation
            </span>
            <p className="font-kannada bilingual-mixed-text font-semibold text-[9.5px] text-slate-800 leading-[1.2] break-words">
              {designationText}
            </p>
          </div>

          {/* BLOOD GROUP */}
          <div className="leading-[1.22]">
            <span className="font-kannada bilingual-mixed-text text-[7.6px] font-bold text-[#6B0D14]">
              ರಕ್ತದ ಗುಂಪು / Blood Group:{' '}
            </span>
            <span className="font-extrabold text-[10.8px] text-[#991B1B]">
              {activeMember.bloodGroup || '—'}
            </span>
          </div>

          {/* MOBILE NO */}
          <div className="leading-[1.22]">
            <span className="font-kannada bilingual-mixed-text text-[7.4px] font-bold text-[#6B0D14]">
              ಮೊಬೈಲ್ ಸಂಖ್ಯೆ / Mobile No:{' '}
            </span>
            <span className="font-mono font-bold text-[10.2px] text-[#111827]">
              {activeMember.phone}
            </span>
          </div>

          {/* DISTRICT */}
          <div className="leading-[1.22]">
            <span className="font-kannada bilingual-mixed-text text-[7.6px] font-bold text-[#6B0D14]">
              ಜಿಲ್ಲೆ / District:{' '}
            </span>
            <span className="font-kannada bilingual-mixed-text font-semibold text-[10px] text-[#111827] break-words">
              {activeMember.district || 'Bengaluru'}
            </span>
          </div>

          {/* ID NUMBER */}
          <div className="leading-[1.22]">
            <span className="font-kannada bilingual-mixed-text text-[7.4px] font-bold text-[#6B0D14]">
              ಗುರುತಿನ ಸಂಖ್ಯೆ / ID Number:{' '}
            </span>
            <span className="font-mono font-bold text-[10.5px] text-[#800000] tracking-tight break-all">
              {activeMember.membershipId}
            </span>
          </div>
        </div>
      </div>

      {/* 3. OFFICIAL TRANSPARENT BLUE-INK SIGNATURES ROW */}
      <div className="relative z-10 px-[12px] pb-[4px] pt-[2px]">
        <div className="grid grid-cols-2 gap-3 items-end border-t border-[#D4AF37]/60 pt-[3px]">
          {/* Signature 1: ಡಾ. ವೇಣುಗೋಪಾಲ ಎಂ ವಿ */}
          <div className="flex flex-col items-center text-center">
            <div className="h-[28px] w-full flex items-end justify-center">
              <img
                src="/assets/signatures/sig_venugopala.png"
                alt="ಡಾ. ವೇಣುಗೋಪಾಲ ಎಂ ವಿ"
                className="max-h-[28px] max-w-full object-contain block"
              />
            </div>
            <div className="w-full border-t border-[#6B0D14]/45 mt-[2px] pt-[1.5px]">
              <p className="font-kannada font-bold text-[8.2px] text-[#52080E] leading-[1.2]">
                ಡಾ. ವೇಣುಗೋಪಾಲ ಎಂ ವಿ
              </p>
              <span className="font-kannada bilingual-mixed-text font-semibold text-[6.8px] text-slate-700 block leading-[1.18]">
                ಸಂಸ್ಥಾಪಕ ರಾಜ್ಯಾಧ್ಯಕ್ಷರು
              </span>
              <span className="font-semibold text-[6.2px] text-slate-600 block leading-[1.1]">
                Founder State President
              </span>
            </div>
          </div>

          {/* Signature 2: ಡಾ. ಸತೀಶ್ ಸಿಂಹ ಎಚ್ಎಸ್ */}
          <div className="flex flex-col items-center text-center">
            <div className="h-[28px] w-full flex items-end justify-center">
              <img
                src="/assets/signatures/sig_satish_simha.png"
                alt="ಡಾ. ಸತೀಶ್ ಸಿಂಹ ಎಚ್ಎಸ್"
                className="max-h-[28px] max-w-full object-contain block"
              />
            </div>
            <div className="w-full border-t border-[#6B0D14]/45 mt-[2px] pt-[1.5px]">
              <p className="font-kannada font-bold text-[8.2px] text-[#52080E] leading-[1.2]">
                ಡಾ. ಸತೀಶ್ ಸಿಂಹ ಎಚ್ಎಸ್
              </p>
              <span className="font-kannada bilingual-mixed-text font-semibold text-[6.8px] text-slate-700 block leading-[1.18]">
                ರಾಜ್ಯ ಪ್ರಧಾನ ಕಾರ್ಯದರ್ಶಿ
              </span>
              <span className="font-semibold text-[6.2px] text-slate-600 block leading-[1.1]">
                State General Secretary
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. FULL-WIDTH MAROON FOOTER RIBBON (No letter-spacing on Kannada so conjuncts stay crisp) */}
      <div
        className="relative z-10 mt-auto border-t-[1.5px] border-[#D4AF37] pt-[2px] pb-[6px] px-2 text-center"
        style={{
          background: 'linear-gradient(90deg, #52080E 0%, #7B1018 50%, #52080E 100%)'
        }}
      >
        <p className="font-kannada font-bold text-[#F7E7A9] text-[10.8px] leading-[1.4] flex items-center justify-center gap-[9px]">
          <span>★</span>
          <span>ಧರ್ಮ</span>
          <span>★</span>
          <span>ಐಕ್ಯತೆ</span>
          <span>★</span>
          <span>ಸೇವೆ</span>
          <span>★</span>
        </p>
      </div>
    </SacredPortraitCardShell>
  );

  // Render Back Card Inner Content (No valid date / issue date)
  const renderBackCard = () => (
    <SacredPortraitCardShell cardRef={backCardRef} id="aktapa-card-back">
      {/* 1. TOP MAROON & GOLD POINTED RIBBON */}
      <div className="relative z-10 px-[10px] pt-[6px] pb-[2px]">
        <PointedRibbon
          title="ಅಧಿಕಾರ ಮತ್ತು ಸೂಚನೆಗಳು / Authorization & Notes"
          textSizeClass="text-[7.2px]"
        />
      </div>

      {/* 1B. COMPACT SACRED ROW: First shreelakshmi.jpg + Next 3-Acharyas Image */}
      <div className="relative z-10 flex items-center justify-center gap-[6px] px-[10px] pb-[2px]">
        <div className="h-[34px] rounded-[4px] border border-[#C8922A] bg-white p-[1px] shadow-xs overflow-hidden shrink-0">
          <img
            src="/assets/shreelakshmi.jpg"
            alt="Sri Gayatri Devi"
            className="h-full w-auto object-cover block rounded-[2px]"
          />
        </div>
        <div className="h-[34px] rounded-[4px] border border-[#C8922A]/85 bg-white p-[1px] shadow-xs overflow-hidden shrink-0">
          <img
            src="/assets/trimathastha_acharyas.jpg"
            alt="Trimathastha Acharyas"
            className="h-full w-auto object-contain block rounded-[2px]"
          />
        </div>
      </div>

      {/* 2. INNER ROUNDED CREAM INFO PANEL (Thin Double Gold Border) */}
      <div className="relative z-10 mx-[10px] my-[2px] flex-1 rounded-[10px] border-[1.8px] border-[#C8922A] bg-[#FFFDF8]/95 px-[9px] py-[5px] shadow-sm flex flex-col justify-between text-left">
        <div className="pointer-events-none absolute inset-[2.5px] rounded-[7px] border border-[#E2CA52]/75" />

        {/* Registered Office Address */}
        <div className="relative z-10 flex items-start gap-[7px]">
          <div className="w-[20px] h-[20px] rounded-full bg-[#6B0D14] border border-[#D4AF37] flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
            <MapPin className="w-[10.5px] h-[10.5px] text-[#F7E7A9]" />
          </div>
          <div className="min-w-0">
            <strong className="block font-kannada bilingual-mixed-text text-[#52080E] font-bold text-[7.6px] leading-[1.15]">
              ಪ್ರಧಾನ ಕಚೇರಿ / Registered Office
            </strong>
            <p className="text-[7.3px] text-slate-800 font-sans font-semibold leading-[1.22] mt-[1px]">
              No.66, Khata No.241, Assessment No.159, Huikyathanahalli Village, Dasanapura Hobli, Bengaluru North Taluk
            </p>
            <p className="font-kannada font-semibold text-[7.5px] text-[#111827] leading-[1.24] mt-[1px]">
              ನಂ.66, ಖಾತಾ ನಂ.241, ಅಸೆಸ್ಮೆಂಟ್ ನಂ.159ನೇ, ಹಾಗೂ ಹಾರೋಕ್ಯಾತನಳ್ಳಿ ಗ್ರಾಮ, ದಾಸನಪುರ ಹೋಬಳಿ, ಬೆಂಗಳೂರು ಉತ್ತರ ತಾಲ್ಲೂಕು
            </p>
          </div>
        </div>

        <LotusDivider className="relative z-10 my-0" />

        {/* Helpline / Contact Numbers */}
        <div className="relative z-10 flex items-center gap-[7px]">
          <div className="w-[20px] h-[20px] rounded-full bg-[#6B0D14] border border-[#D4AF37] flex items-center justify-center shrink-0 shadow-xs">
            <Phone className="w-[10.5px] h-[10.5px] text-[#F7E7A9]" />
          </div>
          <div className="leading-[1.18] min-w-0">
            <span className="font-kannada bilingual-mixed-text text-[#52080E] font-bold text-[7.4px] block">
              ಸಹಾಯವಾಣಿ / Emergency Helpline
            </span>
            <span className="font-mono font-bold text-[9px] text-[#111827]">
              9880644409 • 7975678005 • 98457 30892
            </span>
          </div>
        </div>

        <LotusDivider className="relative z-10 my-0" />

        {/* Official Email */}
        <div className="relative z-10 flex items-center gap-[7px]">
          <div className="w-[20px] h-[20px] rounded-full bg-[#6B0D14] border border-[#D4AF37] flex items-center justify-center shrink-0 shadow-xs">
            <Mail className="w-[10.5px] h-[10.5px] text-[#F7E7A9]" />
          </div>
          <div className="leading-[1.18] min-w-0">
            <span className="font-kannada bilingual-mixed-text text-[#52080E] font-bold text-[7.4px] block">
              ಅಧಿಕೃತ ಇಮೇಲ್ / Official Email
            </span>
            <span className="font-sans font-bold text-[8.8px] text-[#111827]">
              {ORG_DETAILS.email} • www.aktapa.com
            </span>
          </div>
        </div>

        <LotusDivider className="relative z-10 my-0" />

        {/* Official Important Notes */}
        <div className="relative z-10 bg-[#FCF6E6]/90 border border-[#D4AF37]/50 rounded-[5px] px-[7px] py-[3px] space-y-[1px]">
          <p className="font-kannada text-[7.2px] font-semibold text-[#52080E] leading-[1.22]">
            • ಈ ಗುರುತಿನ ಚೀಟಿಯು ಸಂಘದ ಅಧಿಕೃತ ಆಸ್ತಿಯಾಗಿದ್ದು, ದುರುಪಯೋಗಪಡಿಸಿಕೊಳ್ಳುವುದು ಶಿಕ್ಷಾರ್ಹ.
          </p>
          <p className="text-[6.8px] font-medium text-slate-700 leading-[1.18]">
            • Non-transferable official identity card. If found, please return to Pradhana Kacheri.
          </p>
        </div>

        <LotusDivider className="relative z-10 my-0" />

        {/* Bottom 2-Column Scanner Row: Verification QR + Official UPI Scanner (No valid/issue date) */}
        <div className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-start gap-[8px] pb-[2px]">
          {/* Left: Live Member Verification QR Code */}
          <div className="flex flex-col items-center text-center">
            <div className="w-[50px] h-[50px] rounded-[5px] border border-[#C8922A] p-[2px] bg-white shadow-xs flex items-center justify-center">
              <QRCodeCanvas
                value={verificationUrl}
                size={44}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#111827"
              />
            </div>
            <span className="font-kannada bilingual-mixed-text text-[6.4px] font-bold text-[#52080E] mt-[2px] leading-[1.2]">
              ಪರಿಶೀಲನೆಗೆ ಸ್ಕ್ಯಾನ್ / Scan to Verify
            </span>
          </div>

          {/* Vertical Hairline Gold Divider */}
          <div className="w-px self-stretch bg-gradient-to-b from-transparent via-[#C8922A]/65 to-transparent my-0.5" />

          {/* Right: Official Bank UPI Scanner */}
          <div className="flex flex-col items-center text-center">
            <div className="w-[50px] h-[50px] rounded-[5px] border border-[#C8922A] p-[2px] bg-white shadow-xs overflow-hidden flex items-center justify-center">
              <img
                src="/assets/aktapa_scanner.jpg"
                alt="AKTAPA Bank UPI Scanner"
                className="w-full h-full object-contain contrast-125 brightness-105 block"
              />
            </div>
            <span className="text-[6.4px] font-mono font-bold text-[#52080E] mt-[2px] leading-[1.15]">
              AKTAPASAMITHI@kbl
            </span>
            <span className="font-kannada bilingual-mixed-text text-[5.9px] font-semibold text-slate-600 leading-[1.2] mt-[0.5px]">
              ಅಧಿಕೃತ UPI / Official UPI Scanner
            </span>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM MAROON FOOTER STRIP */}
      <div
        className="relative z-10 mt-auto border-t-[1.5px] border-[#D4AF37] pt-[2px] pb-[5px] px-2 text-center"
        style={{
          background: 'linear-gradient(90deg, #52080E 0%, #7B1018 50%, #52080E 100%)'
        }}
      >
        <p className="font-kannada bilingual-mixed-text text-[6.7px] font-bold text-[#F7E7A9] leading-[1.24]">
          ಕರ್ನಾಟಕ ಸರ್ಕಾರ ಅನುಮೋದಿತ / Approved By Karnataka Govt · Reg: NGB-4-00747-2025-26
        </p>
        <p className="text-[6.4px] font-mono font-semibold text-[#FFFDF5]/95 leading-[1.2] mt-[0.5px]">
          {ORG_DETAILS.email} · 9880644409 · www.aktapa.com
        </p>
      </div>
    </SacredPortraitCardShell>
  );

  return (
    <div className="py-8 px-2 sm:px-4 max-w-6xl mx-auto">
      {/* Header & Search */}
      <div className="text-center mb-8 no-print">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-gold-500/15 border border-gold-500/40 text-maroon-900 text-xs font-semibold mb-2 shadow-sm">
          <Award className="w-3.5 h-3.5 text-gold-600" />
          <span>ಅಧಿಕೃತ ಡಿಜಿಟಲ್ ಗುರುತಿನ ಚೀಟಿ / Official Smart PVC ID Card</span>
        </div>
        <h2 className="font-kannada text-2xl sm:text-3xl font-bold text-maroon-900">
          ಡಿಜಿಟಲ್ ಐಡಿ ಕಾರ್ಡ್ ಕೇಂದ್ರ
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl mx-auto">
          ಅಧಿಕೃತ ಭಾವಚಿತ್ರ, ಡಿಜಿಟಲ್ ಯುಪಿಐ ಸ್ಕ್ಯಾನರ್, ಮತ್ತು ರಾಜ್ಯ ಪದಾಧಿಕಾರಿಗಳ ಅಧಿಕೃತ ಸಹಿ ಹೊಂದಿರುವ ಸ್ಮಾರ್ಟ್ ಐಡಿ ಕಾರ್ಡ್
        </p>

        {/* Member ID Search Bar */}
        <form onSubmit={handleSearch} className="mt-5 max-w-md mx-auto flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="ಸದಸ್ಯತ್ವ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ (e.g. AKTAPA000001)"
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gold-400 bg-white shadow-sm focus:ring-2 focus:ring-gold-500 outline-none text-xs sm:text-sm font-medium"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-5 py-2.5 rounded-xl bg-maroon-800 hover:bg-maroon-900 text-gold-200 text-xs sm:text-sm font-bold shadow flex items-center gap-1.5 transition cursor-pointer"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>ಹುಡುಕಿ / Find</span>}
          </button>
        </form>

        {/* Payment Verification Status Lock Banner */}
        {isPaymentLocked && (
          <div className="mt-5 max-w-2xl mx-auto rounded-2xl border-2 border-amber-500 bg-amber-50 px-4 py-3.5 text-left shadow-md flex items-start gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0 mt-0.5">
              <Clock className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-1">
              <p className="font-kannada font-bold text-sm text-maroon-950">
                ₹{activeMember.paymentAmount ?? 200} ಪಾವತಿ ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ / Payment Submitted — Pending Verification
              </p>
              <p className="text-slate-700 leading-relaxed">
                Membership Application ID: <strong className="font-mono text-maroon-900">{activeMember.membershipId}</strong>
                {activeMember.utrNumber ? (
                  <>
                    {' '}
                    · UTR: <strong className="font-mono text-maroon-900">{activeMember.utrNumber}</strong>
                  </>
                ) : null}
              </p>
              <p className="text-[11px] text-amber-950 font-medium">
                Your Official Digital ID Card download &amp; printing are securely locked until Super Admin verifies your ₹{activeMember.paymentAmount ?? 200} payment in <span className="font-mono font-bold">AKTAPASAMITHI@kbl</span>. Search your ID above after approval to download your card.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Main Preview Container */}
      <div
        className={`flex flex-col ${
          cardSide === 'both' ? 'items-center' : 'lg:flex-row items-center lg:items-start'
        } justify-center gap-8 mb-10`}
      >
        {/* Left Side: Interactive ID Card Viewport */}
        <div ref={viewportMeasureRef} className="w-full flex flex-col items-center">
          {/* Card Side Toggle Tabs */}
          <div className="flex items-center gap-1 mb-5 bg-sand-200 p-1.5 rounded-2xl border border-gold-300 shadow-sm w-full max-w-[400px] no-print">
            <button
              onClick={() => setCardSide('front')}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                cardSide === 'front'
                  ? 'bg-maroon-800 text-gold-200 shadow-md scale-[1.02]'
                  : 'text-slate-700 hover:text-maroon-900'
              }`}
            >
              ಮುಂಭಾಗ / Front Side
            </button>
            <button
              onClick={() => setCardSide('back')}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                cardSide === 'back'
                  ? 'bg-maroon-800 text-gold-200 shadow-md scale-[1.02]'
                  : 'text-slate-700 hover:text-maroon-900'
              }`}
            >
              ಹಿಂಭಾಗ / Back Side
            </button>
            <button
              onClick={() => setCardSide('both')}
              className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer ${
                cardSide === 'both'
                  ? 'bg-maroon-800 text-gold-200 shadow-md scale-[1.02]'
                  : 'text-slate-700 hover:text-maroon-900'
              }`}
            >
              ಎರಡೂ ಬದಿ / Dual
            </button>
          </div>

          {/* Cards Viewport Area (Fixed 356×480px Portrait; scaled cleanly on small viewports) */}
          <div className="flex flex-wrap items-start justify-center gap-6">
            {/* FRONT CARD SLOT */}
            <div
              className={isFrontVisible ? 'id-card-print-container block' : 'id-card-offscreen'}
              aria-hidden={!isFrontVisible}
            >
              {isFrontVisible && (
                <p className="font-kannada bilingual-mixed-text text-center font-serif font-bold text-xs text-[#946507] mb-1.5 no-print">
                  ಮುಂಭಾಗ / FRONT
                </p>
              )}
              <div
                className="id-card-scale-box mx-auto relative"
                style={isFrontVisible ? scaledBoxStyle : { width: `${CARD_WIDTH}px`, height: `${CARD_HEIGHT}px` }}
              >
                <div
                  className="id-card-scale-inner"
                  style={isFrontVisible ? scaledInnerStyle : { width: `${CARD_WIDTH}px`, height: `${CARD_HEIGHT}px` }}
                >
                  {renderFrontCard()}
                </div>
                {isPaymentLocked && isFrontVisible && (
                  <PendingVerificationVeil amount={activeMember.paymentAmount} />
                )}
              </div>
              {isFrontVisible && (
                <p className="text-center text-xs font-semibold text-slate-600 mt-2 no-print">
                  ಮುಂಭಾಗ / Front Side
                </p>
              )}
            </div>

            {/* BACK CARD SLOT */}
            <div
              className={isBackVisible ? 'id-card-print-container block' : 'id-card-offscreen'}
              aria-hidden={!isBackVisible}
            >
              {isBackVisible && (
                <p className="font-kannada bilingual-mixed-text text-center font-serif font-bold text-xs text-[#946507] mb-1.5 no-print">
                  ಹಿಂಭಾಗ / BACK
                </p>
              )}
              <div
                className="id-card-scale-box mx-auto relative"
                style={isBackVisible ? scaledBoxStyle : { width: `${CARD_WIDTH}px`, height: `${CARD_HEIGHT}px` }}
              >
                <div
                  className="id-card-scale-inner"
                  style={isBackVisible ? scaledInnerStyle : { width: `${CARD_WIDTH}px`, height: `${CARD_HEIGHT}px` }}
                >
                  {renderBackCard()}
                </div>
                {isPaymentLocked && isBackVisible && (
                  <PendingVerificationVeil amount={activeMember.paymentAmount} />
                )}
              </div>
              {isBackVisible && (
                <p className="text-center text-xs font-semibold text-slate-600 mt-2 no-print">
                  ಹಿಂಭಾಗ / Back Side (Verification QR &amp; Bank Scanner)
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Action Controls & Export Tools */}
        <div className="w-full max-w-md shrink-0 space-y-4 bg-white p-6 rounded-3xl border-2 border-gold-300 shadow-xl no-print">
          <div className="border-b border-gold-200 pb-3">
            <h4 className="font-kannada font-bold text-lg text-maroon-900">
              ಐಡಿ ಕಾರ್ಡ್ ಡೌನ್‌ಲೋಡ್ ಆಯ್ಕೆಗಳು
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">
              Portrait PVC Card Export for Smart Card Printers &amp; WhatsApp
            </p>
          </div>

          {/* Download PDF button */}
          <button
            onClick={handleDownloadPDF}
            disabled={downloading || isPaymentLocked}
            className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-gradient-to-r from-maroon-800 to-maroon-900 text-gold-200 hover:text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-xl transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPaymentLocked ? (
              <Lock className="w-4 h-4 text-gold-400" />
            ) : downloading ? (
              <Loader2 className="w-4 h-4 animate-spin text-gold-400" />
            ) : (
              <Download className="w-4 h-4 text-gold-400" />
            )}
            <span className="font-kannada">PVC ಪ್ರಿಂಟ್ PDF ಡೌನ್‌ಲೋಡ್ (Print PDF)</span>
          </button>

          {/* Download Front PNG */}
          <button
            onClick={() => handleDownloadPNG('front')}
            disabled={downloading || isPaymentLocked}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-sand-100 hover:bg-gold-100 text-maroon-950 font-bold text-xs sm:text-sm border border-gold-400 shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPaymentLocked ? <Lock className="w-4 h-4 text-maroon-800" /> : <Download className="w-4 h-4 text-maroon-800" />}
            <span className="font-kannada">ಮುಂಭಾಗ HD ಚಿತ್ರ ಡೌನ್‌ಲೋಡ್ / Front PNG</span>
          </button>

          {/* Download Back PNG */}
          <button
            onClick={() => handleDownloadPNG('back')}
            disabled={downloading || isPaymentLocked}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-sand-100 hover:bg-gold-100 text-maroon-950 font-bold text-xs sm:text-sm border border-gold-400 shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPaymentLocked ? <Lock className="w-4 h-4 text-maroon-800" /> : <Download className="w-4 h-4 text-maroon-800" />}
            <span className="font-kannada">ಹಿಂಭಾಗ HD ಚಿತ್ರ ಡೌನ್‌ಲೋಡ್ / Back PNG</span>
          </button>

          {/* Direct Print */}
          <button
            onClick={handlePrint}
            disabled={isPaymentLocked}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>ನೇರ ಮುದ್ರಣ / Print Card</span>
          </button>

          {/* WhatsApp Share */}
          <button
            onClick={handleWhatsAppShare}
            disabled={isPaymentLocked}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Share2 className="w-4 h-4 text-white" />
            <span>ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳಿ / Share on WhatsApp</span>
          </button>

          {/* Quick Specifications Info Pill */}
          <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-[11px] text-amber-900 space-y-1">
            <p className="font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
              <span>ಅಧಿಕೃತ ವಿನ್ಯಾಸದ ವಿಶೇಷತೆಗಳು / Specifications:</span>
            </p>
            <ul className="list-disc pl-4 space-y-0.5 text-[10.5px] text-slate-700">
              <li>Vertical Ornate Portrait PVC Card (300+ DPI Export)</li>
              <li>Official UPI Scanner: <code className="font-mono text-slate-900 font-bold">AKTAPASAMITHI@kbl</code></li>
              <li>ಡಾ. ವೇಣುಗೋಪಾಲ ಎಂ ವಿ &amp; ಡಾ. ಸತೀಶ್ ಸಿಂಹ ಎಚ್ಎಸ್ ಅಧಿಕೃತ ನೀಲಿ ಸಹಿ (Transparent Blue Ink)</li>
              <li>ಸುರಕ್ಷತಾ ಗೋಲ್ಡ್ ವಾಟರ್‌ಮಾರ್ಕ್ &amp; ಧರ್ಮ-ಐಕ್ಯತೆ-ಸೇವೆ ಲಾಂಛನ</li>
            </ul>
          </div>

          {/* Live QR Verification Link */}
          <div className="pt-2 border-t border-slate-200 text-center">
            <a
              href={verificationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon-800 hover:text-maroon-950 underline"
            >
              <span>ಕ್ಯೂಆರ್ ಪರಿಶೀಲನಾ ಪುಟ ತೆರೆಯಿರಿ / Test Verification</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DigitalIdCard;
