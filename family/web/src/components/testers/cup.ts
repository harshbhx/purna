// The cup of tea with thirty dots round it: where its middle is, and how far out the dots stand. The page, the first sheet and
// the picture a shared link shows all draw it from these.

/** The cup in media/kit/mug: its middle and its radius in the picture's own pixels, so the dots stand round the cup and not
 *  round the cup and its handle. */
export const CUP = { w: 1092, h: 784, x: 281.5, y: 281.5, r: 228.5 };
/** Half the side of the square everything is drawn in, and how far out the dots stand. In cups: the cup's radius is 1. */
export const REACH = 2.36, OUT = 2;
/** Where the picture of the cup goes in that square, in percent. */
export const cupPlace = { left: `${((REACH - CUP.x / CUP.r) / (2 * REACH)) * 100}%`, top: `${((REACH - CUP.y / CUP.r) / (2 * REACH)) * 100}%`, width: `${(CUP.w / CUP.r / (2 * REACH)) * 100}%` };
