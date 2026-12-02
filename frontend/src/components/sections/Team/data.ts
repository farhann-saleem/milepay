// Team ("The team behind MilePay"): who builds MilePay, in the order they appear.
// Photos are web crops in public/milepay/team/ (originals in art/team/). Each photo is a
// landscape scene (about 3:2) with the person standing in the middle, because the card grows
// into a full screen scene during the scroll animation.

export type TeamMember = {
  name: string;
  role: string;
  /** Landscape scene photo and its pixel size (the size sets the crop maths). */
  photo: { src: string; width: number; height: number; alt: string };
  /** Centre of the face, in percent of the photo (x, y). The card crop keeps it in view. */
  focus: [number, number];
  /** How far the small card zooms in from the full scene (1 = no zoom). */
  cardZoom: number;
  /** Ellipse left untinted so the person keeps natural colour: centre x, y and radius x, y, in
   *  percent of the photo. Keep it inside the person, or the old backdrop shows as a halo. */
  keep: [number, number, number, number];
  /** Colour washed over the photo's background, and the card's colour while it loads.
   *  Usman takes 8x's blue; Farhan a neutral grey from his studio backdrop. */
  tint: string;
};

export const heading = "The team behind MilePay";
export const intro = "The two engineers who design and build MilePay, from the first screen to the server checks.";

export const team: TeamMember[] = [
  {
    name: "Muhammad Usman Iqbal",
    role: "Frontend lead",
    photo: {
      src: "/milepay/team/usman-iqbal.webp",
      width: 1600,
      height: 1067,
      alt: "Muhammad Usman Iqbal standing in a bright office",
    },
    focus: [50.5, 30],
    cardZoom: 1.55,
    keep: [50.5, 64, 24, 66],
    tint: "#2e54e2",
  },
  {
    name: "Muhammad Farhan Saleem",
    role: "Backend lead",
    photo: {
      src: "/milepay/team/farhan-saleem.webp",
      width: 1600,
      height: 1067,
      alt: "Muhammad Farhan Saleem in a studio portrait, wearing glasses",
    },
    focus: [50, 50],
    cardZoom: 1.35,
    keep: [50, 62, 18, 58],
    tint: "#76787e",
  },
];
