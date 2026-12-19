import remToPx from 'postcss-rem-to-responsive-pixel';

// rem would follow each website's root font size.
export default {
  plugins: [remToPx({ rootValue: 16, propList: ['*'], transformUnit: 'px' })],
};
