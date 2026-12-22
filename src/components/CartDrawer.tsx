import React from 'react';
import { formatNaira } from '../data/defaultData';
import type { Product } from '../types';

export interface CartDrawerItem extends Product {
  qty: number;
  lineTotal: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  items: CartDrawerItem[];
  subtotal: number;
  onClose: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedCheckout: () => void;
  onImgFallback: (e: React.SyntheticEvent<HTMLImageElement>) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  subtotal,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedCheckout,
  onImgFallback,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div onClick={onClose} className="absolute inset-0 bg-[#2D1C12]/60 backdrop-blur-sm" />
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-[#FAF5ED] border-l border-[#E5D9C8] shadow-2xl flex flex-col text-[#2D1C12]">
        <div className="bg-[#FFFDF8] border-b border-[#E5D9C8] text-[#2D1C12] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <svg className="w-5 h-5 shrink-0 text-[#B57C2E]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <h3 className="text-sm font-extrabold uppercase tracking-wider truncate">Your Shopping Cart</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="text-[#7A6555] hover:text-[#B57C2E] text-2xl leading-none transition shrink-0"
          >
            &times;
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#FAF5ED]">
          {!items.length ? (
            <div className="text-center py-16 space-y-3">
              <p className="text-base font-bold text-[#2D1C12]">Your cart is empty</p>
              <p className="text-xs font-medium text-[#6E5849]">Explore our handcrafted sofas, beds, and kitchen cabinets.</p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 bg-[#FFFDF8] p-3.5 rounded-xl border border-[#E5D9C8] shadow-xs"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  onError={onImgFallback}
                  className="w-20 h-20 object-cover rounded-lg shrink-0 bg-[#FAF5ED]"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-bold text-xs text-[#2D1C12] truncate">{item.name}</h4>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      className="text-xs font-semibold text-red-700 hover:text-[#B57C2E] hover:underline shrink-0 transition"
                    >
                      Remove
                    </button>
                  </div>
                  <p className="text-xs text-[#7A6555] mt-0.5 tabular-nums">{formatNaira(item.price)} each</p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#E5D9C8] rounded-full overflow-hidden bg-[#FAF5ED]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        className="px-2.5 py-0.5 hover:bg-[#B57C2E] hover:text-[#1D1008] font-bold text-sm transition"
                      >
                        -
                      </button>
                      <span className="px-3 text-xs font-bold tabular-nums">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        className="px-2.5 py-0.5 hover:bg-[#B57C2E] hover:text-[#1D1008] font-bold text-sm transition"
                      >
                        +
                      </button>
                    </div>
                    <span className="font-extrabold text-sm text-[#2D1C12] tabular-nums">
                      {formatNaira(item.lineTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E5D9C8] bg-[#FFFDF8] p-5 space-y-3">
            <div className="flex justify-between text-sm text-[#6E5849]">
              <span className="font-semibold">Subtotal</span>
              <span className="font-extrabold text-[#2D1C12] tabular-nums">{formatNaira(subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#7A6555]">
              <span>Estimated Delivery</span>
              <span className="text-[#2D1C12] font-bold">Calculated at checkout</span>
            </div>
            <div className="pt-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={onProceedCheckout}
                className="w-full bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] font-bold py-3 rounded-full shadow-md transition text-xs uppercase tracking-wider"
              >
                Proceed to Checkout &rarr;
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full text-xs font-semibold text-[#6E5849] hover:bg-[#B57C2E] hover:text-[#1D1008] rounded-full py-1.5 transition"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
