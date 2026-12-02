import styles from './EnquiryForm.module.css';

/**
 * The sales sent view's drawing (F.4): "Into the tray", the Sent screen picked on the Enquiry Sent
 * State canvas (Devagya, 30 Nov 2026). The card slides into the tray, then the blue check pops up
 * over it. It plays once as the view arrives, and not at all with reduced motion; `still` draws it
 * at rest (the already-sent card, Journey 2). Drawn to the
 * canvas's geometry and colours: an illustration, so its colours live in the drawing, as in
 * public/illustrations; the form's stylesheet only sizes and plays it.
 */
export function SentTray({ still = false }: { still?: boolean }) {
  return (
    <svg
      className={still ? `${styles.tray} ${styles.trayStill}` : styles.tray}
      viewBox="-42 -10.5 144.6 91"
      preserveAspectRatio="xMidYMid meet"
      overflow="visible"
      aria-hidden="true"
      focusable="false"
    >
      {/* The tray's base. */}
      <polygon
        fill="#dbe4ff"
        stroke="#0048ff"
        strokeWidth="0.9"
        strokeLinejoin="round"
        points="-39,17.5 65,77.5 65,72.5 -39,12.5"
      />
      <polygon
        fill="#b8c8ff"
        stroke="#0048ff"
        strokeWidth="0.9"
        strokeLinejoin="round"
        points="99.6,57.5 65,77.5 65,72.5 99.6,52.5"
      />
      <polygon
        fill="#eef2ff"
        stroke="#0048ff"
        strokeWidth="0.9"
        strokeLinejoin="round"
        points="-4.3,-7.5 99.6,52.5 65,72.5 -39,12.5"
      />
      <line
        stroke="#0048ff"
        strokeWidth="1"
        strokeLinecap="round"
        strokeDasharray="3 3"
        x1="-10.4"
        y1="9"
        x2="43.3"
        y2="40"
      />
      {/* The tray's floor and its back walls. */}
      <polygon
        fill="#dbe4ff"
        stroke="#0048ff"
        strokeWidth="0.9"
        strokeLinejoin="round"
        points="55.4,33 90.1,53 65.8,67 31.2,47"
      />
      <polygon
        fill="#ffffff"
        stroke="#0048ff"
        strokeWidth="0.9"
        strokeLinejoin="round"
        points="55.4,33 90.1,53 90.1,45 55.4,25"
      />
      <polygon
        fill="#ffffff"
        stroke="#0048ff"
        strokeWidth="0.9"
        strokeLinejoin="round"
        points="55.4,33 31.2,47 31.2,39 55.4,25"
      />
      {/* The card, sliding in along the path. */}
      <g className={styles.traySlide}>
        <polygon
          fill="#dbe4ff"
          stroke="#0048ff"
          strokeWidth="0.9"
          strokeLinejoin="round"
          points="40.7,46 65,60 65,58.5 40.7,44.5"
        />
        <polygon
          fill="#b8c8ff"
          stroke="#0048ff"
          strokeWidth="0.9"
          strokeLinejoin="round"
          points="80.5,51 65,60 65,58.5 80.5,49.5"
        />
        <polygon
          fill="#ffffff"
          stroke="#0048ff"
          strokeWidth="0.9"
          strokeLinejoin="round"
          points="56.3,35.5 80.5,49.5 65,58.5 40.7,44.5"
        />
        <line
          stroke="#0048ff"
          strokeWidth="1.8"
          strokeLinecap="round"
          x1="55.9"
          y1="39.8"
          x2="73.2"
          y2="49.8"
        />
        <line
          stroke="#b8c8ff"
          strokeWidth="1.5"
          strokeLinecap="round"
          x1="51.1"
          y1="42.5"
          x2="64.1"
          y2="50"
        />
        <line
          stroke="#b8c8ff"
          strokeWidth="1.5"
          strokeLinecap="round"
          x1="47.6"
          y1="44.5"
          x2="56.3"
          y2="49.5"
        />
      </g>
      {/* The tray's front walls, over the card. */}
      <polygon
        fill="#dbe4ff"
        stroke="#0048ff"
        strokeWidth="0.9"
        strokeLinejoin="round"
        points="31.2,47 65.8,67 65.8,59 31.2,39"
      />
      <polygon
        fill="#b8c8ff"
        stroke="#0048ff"
        strokeWidth="0.9"
        strokeLinejoin="round"
        points="90.1,53 65.8,67 65.8,59 90.1,45"
      />
      {/* The check, popping up once the card is in. */}
      <line
        className={styles.trayPop}
        stroke="#0048ff"
        strokeWidth="1"
        strokeDasharray="2 2"
        x1="60.6"
        y1="18"
        x2="60.6"
        y2="40"
      />
      <g className={styles.trayPop}>
        <circle fill="#0048ff" cx="60.6" cy="9" r="9" />
        <path
          stroke="#ffffff"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M56.8 9l2.5 2.5 5.1-5.1"
        />
      </g>
      {/* Where the card came from: the one peridot accent. */}
      <circle fill="#d7f04a" stroke="#0048ff" strokeWidth="1" cx="-10.4" cy="9" r="3.2" />
    </svg>
  );
}
