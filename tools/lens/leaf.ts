// The demo's person (Snap's Leaf kit) isn't here in Node: this stands where they would.
export class BitmojiProvider {
  static load() { return new BitmojiProvider(); }
  get rootAnchor(): { root: null; headOffset: null } { return { root: null, headOffset: null }; }
  getJoint() { return null; }
}
export class BitmojiBodyVisualizer { apply() {} }
