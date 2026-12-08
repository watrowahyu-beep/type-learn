import React from 'react';

interface VirtualKeyboardProps {
  visible: boolean;
  includePunctuation?: boolean;
  onKeyPress: (char: string) => void;
}

const KEY_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

export const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({
  visible,
  includePunctuation = false,
  onKeyPress,
}) => {
  if (!visible) return null;

  const handlePress = (
    char: string,
    e: React.TouchEvent<HTMLButtonElement> | React.MouseEvent<HTMLButtonElement>
  ) => {
    e.preventDefault();
    onKeyPress(char);
  };

  return (
    <section
      aria-label="Keyboard Layar Sentuh"
      className="bg-slate-900 border-t border-slate-800 px-2 py-2 sm:px-3 sm:py-2.5 z-20 select-none shrink-0"
    >
      <div className="max-w-3xl mx-auto flex flex-col gap-1.5">
        {KEY_ROWS.map((row, rowIndex) => (
          <div key={rowIndex} className="flex justify-center gap-1 sm:gap-1.5">
            {row.map((key) => (
              <button
                key={key}
                type="button"
                onTouchStart={(e) => handlePress(key, e)}
                onMouseDown={(e) => handlePress(key, e)}
                className="flex-1 max-w-[44px] sm:max-w-[52px] min-h-[42px] sm:min-h-[46px] rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-sky-500 text-white font-display font-bold text-sm sm:text-base shadow border-b-2 border-slate-950 transition-colors cursor-pointer"
              >
                {key.toUpperCase()}
              </button>
            ))}

            {rowIndex === 2 && (
              <>
                {includePunctuation && (
                  <>
                    <button
                      type="button"
                      onTouchStart={(e) => handlePress(',', e)}
                      onMouseDown={(e) => handlePress(',', e)}
                      className="min-w-[38px] min-h-[42px] sm:min-h-[46px] px-2.5 rounded-xl bg-slate-700 active:bg-sky-500 text-white font-mono font-bold text-base shadow border-b-2 border-slate-950 cursor-pointer"
                    >
                      ,
                    </button>
                    <button
                      type="button"
                      onTouchStart={(e) => handlePress('.', e)}
                      onMouseDown={(e) => handlePress('.', e)}
                      className="min-w-[38px] min-h-[42px] sm:min-h-[46px] px-2.5 rounded-xl bg-slate-700 active:bg-sky-500 text-white font-mono font-bold text-base shadow border-b-2 border-slate-950 cursor-pointer"
                    >
                      .
                    </button>
                    <button
                      type="button"
                      onTouchStart={(e) => handlePress('-', e)}
                      onMouseDown={(e) => handlePress('-', e)}
                      className="min-w-[38px] min-h-[42px] sm:min-h-[46px] px-2.5 rounded-xl bg-slate-700 active:bg-sky-500 text-white font-mono font-bold text-base shadow border-b-2 border-slate-950 cursor-pointer"
                    >
                      -
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onTouchStart={(e) => handlePress(' ', e)}
                  onMouseDown={(e) => handlePress(' ', e)}
                  className="px-5 sm:px-9 min-h-[42px] sm:min-h-[46px] rounded-xl bg-amber-400 hover:bg-amber-300 active:bg-amber-200 text-slate-950 font-extrabold text-xs sm:text-sm shadow border-b-2 border-amber-600 whitespace-nowrap cursor-pointer"
                >
                  Spasi
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};
