import { Link } from '@/lib/router';
import { Mail } from 'lucide-react';

export default function Footer({
  hidden = false,
}: {
  hidden?: boolean;
}) {
  const socialLinks = [
    {
      name: 'Instagram',
      href: 'https://www.instagram.com/lcp.works/',
      icon: (
        <svg
          className="w-5 h-5 fill-current shrink-0"
          viewBox="0 0 24 24"
        >
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.644-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
      ),
    },
    {
      name: 'Mail',
      href: 'mailto:cs@lcpworks.com',
      icon: (
        <Mail
          className="
            w-5 h-5
            shrink-0
            stroke-[1.75]
          "
        />
      ),
    },
  ];

  return (
    <footer
      data-sticky-footer
      className="
        w-full
        bg-white
        dark:bg-[#121212]
        lg:border-t
        border-white
        dark:border-[#121212]
        select-none
        overflow-hidden
        transition-colors
        duration-300
      "
      style={{
        ...(hidden
          ? {
              opacity: 0,
              visibility: 'hidden',
            }
          : {}),
        paddingBottom:
          'env(safe-area-inset-bottom)',
        backgroundColor:
          'var(--footer-background)',
        borderTopColor:
          'var(--footer-background)',
      }}
    >
      <div
        className="
          max-w-7xl
          mx-auto
          px-4
          sm:px-6
          lg:px-8
          pt-4
          pb-6
          lg:pb-10
        "
      >
        {/* =================================================
            BRAND
            ================================================= */}

        <div
          className="
            grid
            grid-cols-1
            md:grid-cols-3
            gap-10
          "
        >
          <div className="md:col-span-2">
            <div
              className="
                flex
                items-center
                mb-4
                -mt-2
              "
            >
              <img
                src="https://raw.githubusercontent.com/itsspaco0809/scitem-images/main/LCP_logo_trans.png"
                alt="LCP logo"
                className="
                  h-16
                  w-auto
                  object-contain
                  brightness-0
                  dark:invert
                  transition-all
                  duration-300
                "
              />
            </div>

            <p
              className="
                text-neutral-600
                dark:text-neutral-400
                text-sm
                leading-relaxed
                max-w-md
                transition-colors
                duration-300
              "
            >
              Premium custom brick kits inspired by the world's
              most iconic vehicles. Built for collectors, by
              collectors.
            </p>

            <div
              className="
                flex
                gap-3
                mt-6
              "
            >
              {socialLinks.map(
                (item, i) => (
                  <a
                    key={i}
                    href={item.href}
                    aria-label={item.name}
                    target={
                      item.href.startsWith(
                        'http'
                      )
                        ? '_blank'
                        : undefined
                    }
                    rel={
                      item.href.startsWith(
                        'http'
                      )
                        ? 'noopener noreferrer'
                        : undefined
                    }
                    className="
                      w-10
                      h-10
                      rounded-lg
                      bg-neutral-100
                      dark:bg-[#1a1a1a]
                      border
                      border-neutral-200
                      dark:border-neutral-800
                      flex
                      items-center
                      justify-center
                      text-neutral-600
                      dark:text-neutral-400
                      hover:text-neutral-950
                      dark:hover:text-white
                      hover:bg-neutral-200
                      dark:hover:bg-neutral-800
                      transition-all
                      duration-300
                      hover:scale-105
                      shrink-0
                      touch-manipulation
                    "
                  >
                    {item.icon}
                  </a>
                )
              )}
            </div>
          </div>
        </div>

        {/* =================================================
            BOTTOM BAR
            ================================================= */}

        <div
          className="
            mt-8
            pt-6
            lg:mt-12
            lg:pt-8
            border-t
            border-neutral-200
            dark:border-neutral-800
            flex
            flex-col
            lg:flex-row
            items-center
            justify-between
            gap-6
            transition-colors
            duration-300
          "
        >
          <p
            className="
              text-neutral-500
              dark:text-neutral-500
              text-xs
              text-center
              lg:text-left
              transition-colors
              duration-300
            "
          >
            © {new Date().getFullYear()} LCP.works All rights
            reserved. Not affiliated with the LEGO Group or
            any automobile manufacturers.
          </p>

          <div
            className="
              flex
              flex-col
              sm:flex-row
              items-center
              gap-6
            "
          >
            {/* =================================================
                LEGAL LINKS
                3 ITEMS × 2 ROWS
                ================================================= */}

            <div
              className="
                grid
                grid-cols-3
                items-center
                justify-items-center
                gap-x-5
                gap-y-3
                w-full
                sm:w-auto
              "
            >
              <Link
                to="/privacy-policy"
                className="
                  text-neutral-500
                  dark:text-neutral-500
                  text-xs
                  whitespace-nowrap
                  text-center
                  hover:text-neutral-950
                  dark:hover:text-white
                  transition-colors
                  duration-300
                "
              >
                Privacy Policy
              </Link>

              <Link
                to="/terms-of-service"
                className="
                  text-neutral-500
                  dark:text-neutral-500
                  text-xs
                  whitespace-nowrap
                  text-center
                  hover:text-neutral-950
                  dark:hover:text-white
                  transition-colors
                  duration-300
                "
              >
                Terms of Service
              </Link>

              <Link
                to="/legal-notice"
                className="
                  text-neutral-500
                  dark:text-neutral-500
                  text-xs
                  whitespace-nowrap
                  text-center
                  hover:text-neutral-950
                  dark:hover:text-white
                  transition-colors
                  duration-300
                "
              >
                Legal Notice
              </Link>

              <Link
                to="/shipping-info"
                className="
                  text-neutral-500
                  dark:text-neutral-500
                  text-xs
                  whitespace-nowrap
                  text-center
                  hover:text-neutral-950
                  dark:hover:text-white
                  transition-colors
                  duration-300
                "
              >
                Shipping Info
              </Link>

              <Link
                to="/refund-policy"
                className="
                  text-neutral-500
                  dark:text-neutral-500
                  text-xs
                  whitespace-nowrap
                  text-center
                  hover:text-neutral-950
                  dark:hover:text-white
                  transition-colors
                  duration-300
                "
              >
                Refund Policy
              </Link>

              <Link
                to="/cancellation-policy"
                className="
                  text-neutral-500
                  dark:text-neutral-500
                  text-xs
                  whitespace-nowrap
                  text-center
                  hover:text-neutral-950
                  dark:hover:text-white
                  transition-colors
                  duration-300
                "
              >
                Cancellation Policy
              </Link>
            </div>

            {/* =================================================
                PAYMENT ICONS (Crisp Inline Vector Badges)
                ================================================= */}

            <div
              className="
                flex
                items-center
                gap-2
                shrink-0
              "
              aria-label="Accepted payment methods"
            >
              {/* Apple Pay */}
              <div
                title="Apple Pay"
                className="
                  h-7
                  w-[44px]
                  rounded-[5px]
                  bg-white
                  dark:bg-[#1a1a1a]
                  border
                  border-neutral-200
                  dark:border-neutral-800
                  flex
                  items-center
                  justify-center
                  gap-[2px]
                  text-neutral-900
                  dark:text-white
                  transition-colors
                  duration-300
                "
              >
                <svg
                  className="w-[9.5px] h-[11.5px] fill-current -mt-[1px] shrink-0"
                  viewBox="0 0 384 512"
                  aria-hidden="true"
                >
                  <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
                </svg>
                <span className="text-[10.5px] font-semibold tracking-tight leading-none font-[-apple-system,BlinkMacSystemFont,'Segoe_UI',sans-serif]">
                  Pay
                </span>
              </div>

              {/* VISA */}
              <div
                title="Visa"
                className="
                  h-7
                  w-[44px]
                  rounded-[5px]
                  bg-white
                  dark:bg-[#1a1a1a]
                  border
                  border-neutral-200
                  dark:border-neutral-800
                  flex
                  items-center
                  justify-center
                  text-[#1434CB]
                  dark:text-white
                  transition-colors
                  duration-300
                "
              >
                <svg
                  className="w-[30px] h-[11px]"
                  viewBox="0 0 48 16"
                  aria-hidden="true"
                >
                  <text
                    x="24"
                    y="13.5"
                    textAnchor="middle"
                    fill="currentColor"
                    fontFamily="Arial, Helvetica, sans-serif"
                    fontWeight="900"
                    fontStyle="italic"
                    fontSize="14.5"
                    letterSpacing="-0.5"
                  >
                    VISA
                  </text>
                </svg>
              </div>

              {/* Mastercard */}
              <div
                title="Mastercard"
                className="
                  h-7
                  w-[44px]
                  rounded-[5px]
                  bg-white
                  dark:bg-[#1a1a1a]
                  border
                  border-neutral-200
                  dark:border-neutral-800
                  flex
                  items-center
                  justify-center
                  transition-colors
                  duration-300
                "
              >
                <svg
                  className="w-[28px] h-[18px]"
                  viewBox="0 0 38 24"
                  aria-hidden="true"
                >
                  <circle cx="15" cy="12" r="7" fill="#EB001B" />
                  <circle cx="23" cy="12" r="7" fill="#F79E1B" />
                  <path
                    d="M19 6.255 A7 7 0 0 0 19 17.745 A7 7 0 0 0 19 6.255 Z"
                    fill="#FF5F00"
                  />
                </svg>
              </div>

              {/* American Express */}
              <div
                title="American Express"
                className="
                  h-7
                  w-[44px]
                  rounded-[5px]
                  bg-[#006FCF]
                  border
                  border-[#006FCF]
                  flex
                  items-center
                  justify-center
                "
              >
                <svg
                  className="w-[34px] h-[12px]"
                  viewBox="0 0 44 16"
                  aria-hidden="true"
                >
                  <text
                    x="22"
                    y="12"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontFamily="Arial, Helvetica, sans-serif"
                    fontWeight="900"
                    fontSize="10.5"
                    letterSpacing="0.5"
                  >
                    AMEX
                  </text>
                </svg>
              </div>

              {/* JCB */}
              <div
                title="JCB"
                className="
                  h-7
                  w-[44px]
                  rounded-[5px]
                  bg-white
                  dark:bg-[#1a1a1a]
                  border
                  border-neutral-200
                  dark:border-neutral-800
                  flex
                  items-center
                  justify-center
                  transition-colors
                  duration-300
                "
              >
                <svg
                  className="w-[30px] h-[20px]"
                  viewBox="0 0 36 24"
                  aria-hidden="true"
                >
                  {/* Blue J */}
                  <path
                    d="M6 4 H12 V17 C12 18.657 10.657 20 9 20 H3 V7 C3 5.343 4.343 4 6 4 Z"
                    fill="#0E4C96"
                  />
                  {/* Red C */}
                  <path
                    d="M16.5 4 H22.5 V17 C22.5 18.657 21.157 20 19.5 20 H13.5 V7 C13.5 5.343 14.843 4 16.5 4 Z"
                    fill="#E4002B"
                  />
                  {/* Green B */}
                  <path
                    d="M27 4 H33 V17 C33 18.657 31.657 20 30 20 H24 V7 C24 5.343 25.343 4 27 4 Z"
                    fill="#007B40"
                  />
                  <text
                    x="7.5"
                    y="14.7"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="8.2"
                    fontWeight="800"
                    fontFamily="Arial, Helvetica, sans-serif"
                  >
                    J
                  </text>
                  <text
                    x="18"
                    y="14.7"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="8.2"
                    fontWeight="800"
                    fontFamily="Arial, Helvetica, sans-serif"
                  >
                    C
                  </text>
                  <text
                    x="28.5"
                    y="14.7"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="8.2"
                    fontWeight="800"
                    fontFamily="Arial, Helvetica, sans-serif"
                  >
                    B
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
