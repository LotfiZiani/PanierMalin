import React from 'react';
import { ShieldCheck, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { Product } from '../types';

export const HalalStatusBadge: React.FC<{ product: Product; compact?: boolean }> = ({
  product,
  compact = false,
}) => {
  if (product.halalStatus === 'certified_halal') {
    return (
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E5F5EC] text-[#125B38] border border-[#BEE5CF]"
        title={product.halalNotes || 'Produit officiellement certifié Halal'}
      >
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
        {compact
          ? `Certifié ${product.halalCertifier || 'Halal'}`
          : `Certifié Halal (${product.halalCertifier || 'Vérifié'})`}
      </span>
    );
  }
  if (product.halalStatus === 'halal_compatible') {
    return (
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F3F7F4] text-[#355A47] border border-[#D7E4DC]"
        title="Ingrédient naturellement compatible Halal (non labellisé certifié)"
      >
        <CheckCircle2 className="w-3 h-3 shrink-0" />
        {compact ? 'Compatible' : 'Compatible Halal'}
      </span>
    );
  }
  if (product.halalStatus === 'needs_verification') {
    return (
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]"
        title={product.halalNotes || 'Additif ou ingrédient à vérifier'}
      >
        <AlertTriangle className="w-3 h-3 shrink-0" />
        {compact ? 'À vérifier' : `À vérifier (${product.flaggedAdditives.join(', ') || 'étiquette'})`}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
      <XCircle className="w-3 h-3 shrink-0" />
      Non Halal
    </span>
  );
};

export const NutriScorePill: React.FC<{ score: Product['nutriScore'] }> = ({ score }) => {
  const styles: Record<Product['nutriScore'], string> = {
    A: 'bg-[#1B7A4E] text-white',
    B: 'bg-[#68A832] text-white',
    C: 'bg-[#E5B80B] text-[#17261F]',
    D: 'bg-[#E07A28] text-white',
    E: 'bg-[#D62828] text-white',
  };
  return (
    <span
      className={`inline-flex items-center justify-center w-5 h-5 rounded-md text-[10px] font-extrabold ${styles[score]}`}
      title={`Nutri-Score ${score}`}
    >
      {score}
    </span>
  );
};
