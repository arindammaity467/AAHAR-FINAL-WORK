import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Clock, Instagram, Linkedin, Mail, MapPin, Phone } from 'lucide-react';
import { LuxuryImage } from '../components/ui/LuxuryImage.tsx';
import { Card } from '../components/ui/Card.tsx';
import { Input, Textarea } from '../components/ui/Input.tsx';
import { Button } from '../components/ui/Button.tsx';
import { TableReservationPanel } from '../components/about/TableReservationPanel.tsx';
import {
  type ContactInquiryInput,
  validateContactForm,
} from '../utils/catalogHelpers.ts';
import { apiRequest } from '../utils/apiClient.ts';

const INITIAL_FORM: ContactInquiryInput = {
  name: '',
  email: '',
  partySize: '',
  message: '',
};

type ConciergeTab = 'reserve' | 'inquiry';

const fadeUpVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

const staggeredEntranceVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

export function AboutPage() {
  const [activeTab, setActiveTab] = useState<ConciergeTab>('reserve');
  const [form, setForm] = useState<ContactInquiryInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ContactInquiryInput, string>>
  >({});
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validateContactForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setErrors({});
    const submittedCopy = { ...form };
    setSubmittedName(form.name.trim());
    setForm(INITIAL_FORM);
    void apiRequest('/api/inquiries', {
      method: 'POST',
      body: JSON.stringify(submittedCopy),
    }).catch(() => {});
  };

  return (
    <div className="bg-forest-dark">
      {/* Heritage Story Header */}
      <motion.section
        initial="hidden"
        animate="visible"
        variants={staggeredEntranceVariants}
        className="py-14 lg:py-20 border-b border-forest-border"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <motion.div
              variants={fadeUpVariants}
              className="lg:col-span-6 flex flex-col justify-center space-y-6"
            >
              <p className="type-caption font-medium text-accent-copper">
                Heritage &amp; Craft · Kolkata
              </p>
              <h1 className="type-heading-1 font-medium tracking-[-0.015em] text-ink text-balance">
                Thirty-eight seats dedicated to unhurried evening dining.
              </h1>
              <p className="type-body text-ink-muted">
                AAHAR opened in East Kolkata Township with a clear intention:
                strip away theatrical clutter and focus entirely on provenance,
                hearth heat, and attentive hospitality.
              </p>
              <p className="type-body text-ink-muted">
                Our culinary team collaborates with regional growers, coastal
                dayboat fishermen, and heritage millers to craft a four-course
                repertoire that evolves gently across the calendar.
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link to="/menu">
                  <Button variant="primary" size="md">
                    Explore Seasonal Menu
                  </Button>
                </Link>
                <a href="#contact">
                  <Button variant="secondary" size="md">
                    Reserve a Table
                  </Button>
                </a>
              </div>
            </motion.div>

            <motion.div
              variants={fadeUpVariants}
              className="lg:col-span-6"
            >
              <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-accent-copper/35 bg-forest shadow-xl">
                <LuxuryImage
                  src="/src/assets/images/story_dining_room_1794999618593.jpg"
                  alt="AAHAR East Kolkata dining room tables set with warm linen and candlelight"
                  fallbackTitle="AAHAR Dining Room"
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* Three Culinary Pillars */}
      <section className="py-14 lg:py-16 bg-forest-inset border-b border-forest-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="type-heading-2 font-medium text-ink mb-10">
            Three Pillars of Our Kitchen
          </h2>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={staggeredEntranceVariants}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            <motion.div variants={fadeUpVariants} className="space-y-3">
              <h3 className="type-heading-3 font-medium text-accent-rose">
                01. Provenance &amp; Harvest
              </h3>
              <p className="type-body-small text-ink-muted">
                Line-caught coastal shellfish, pasture-raised poultry, and
                hand-selected winter truffles arrive daily prior to afternoon
                prep.
              </p>
            </motion.div>
            <motion.div variants={fadeUpVariants} className="space-y-3">
              <h3 className="type-heading-3 font-medium text-accent-rose">
                02. Hearth &amp; Precision
              </h3>
              <p className="type-body-small text-ink-muted">
                Japanese binchotan embers and classic copper-pan reductions
                anchor every plate without masking natural ingredient character.
              </p>
            </motion.div>
            <motion.div variants={fadeUpVariants} className="space-y-3">
              <h3 className="type-heading-3 font-medium text-accent-rose">
                03. Cellar Curation
              </h3>
              <p className="type-body-small text-ink-muted">
                Each menu item carries a dedicated pairing note spanning grower
                Champagnes, coastal whites, and zero-proof botanical infusions.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Table Reservations & Private Dining Section */}
      <section id="contact" className="scroll-mt-20 py-16 lg:py-20 bg-forest-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="type-caption font-medium text-accent-mint mb-2">
                  Concierge &amp; Table Reservations
                </p>
                <h2 className="type-heading-1 font-medium tracking-[-0.01em] text-ink text-balance">
                  Reserve Your Evening or Connect With Our Dining Room
                </h2>
              </div>
              <p className="type-body-small text-ink-muted">
                Lock in seats across our Emerald Velvet Room, Chef&apos;s
                Hearth Counter, or Private Tasting Alcove, or write directly to
                our Kolkata hospitality desk.
              </p>

              <Card className="p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <MapPin
                    className="w-4 h-4 text-accent-copper mt-0.5 shrink-0"
                    strokeWidth={1.75}
                  />
                  <div className="text-sm">
                    <p className="font-medium text-ink">Address</p>
                    <p className="text-ink-muted leading-relaxed">
                      307, R.R. Plot Housing Society, Sector H, East Kolkata
                      Township, Kolkata, West Bengal 700107, India
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock
                    className="w-4 h-4 text-accent-copper mt-0.5 shrink-0"
                    strokeWidth={1.75}
                  />
                  <div className="text-sm">
                    <p className="font-medium text-ink">Dinner Hours</p>
                    <p className="text-ink-muted tabular-nums">
                      Tuesday – Sunday · 5:30 PM – 11:00 PM
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone
                    className="w-4 h-4 text-accent-copper mt-0.5 shrink-0"
                    strokeWidth={1.75}
                  />
                  <div className="text-sm">
                    <p className="font-medium text-ink">Telephone</p>
                    <p className="text-ink-muted tabular-nums">
                      <a
                        href="tel:+919002856984"
                        className="hover:text-accent-rose transition-colors"
                      >
                        +91 9002856984
                      </a>
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail
                    className="w-4 h-4 text-accent-copper mt-0.5 shrink-0"
                    strokeWidth={1.75}
                  />
                  <div className="text-sm">
                    <p className="font-medium text-ink">Concierge Email</p>
                    <p className="text-ink-muted">
                      <a
                        href="mailto:maityarindam467@gmail.com"
                        className="hover:text-accent-rose transition-colors"
                      >
                        maityarindam467@gmail.com
                      </a>
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-forest-border flex flex-wrap items-center gap-2">
                  <a
                    href="https://www.instagram.com/sherlock_ari?lqvp=MXJlMzRjMGs4ZndhcA=="
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-forest-border bg-forest-inset text-ink-muted hover:text-ink hover:border-accent-copper transition-colors"
                  >
                    <Instagram className="w-3.5 h-3.5 text-accent-copper" />
                    <span>Instagram</span>
                  </a>
                  <a
                    href="https://www.linkedin.com/in/arindam-maity-467-"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-forest-border bg-forest-inset text-ink-muted hover:text-ink hover:border-accent-copper transition-colors"
                  >
                    <Linkedin className="w-3.5 h-3.5 text-accent-copper" />
                    <span>LinkedIn</span>
                  </a>
                </div>
              </Card>
            </div>

            <div className="lg:col-span-7">
              <Card className="p-6 sm:p-8 space-y-6">
                <div
                  role="tablist"
                  aria-label="Concierge mode"
                  className="inline-flex p-1 bg-forest-inset border border-forest-border rounded-lg"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'reserve'}
                    onClick={() => setActiveTab('reserve')}
                    className={`relative px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      activeTab === 'reserve'
                        ? 'text-forest-dark font-semibold'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {activeTab === 'reserve' && (
                      <motion.span
                        layoutId="concierge-tab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-accent-copper rounded-md shadow-md shadow-accent-copper/30"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">Table Reservation</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'inquiry'}
                    onClick={() => setActiveTab('inquiry')}
                    className={`relative px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      activeTab === 'inquiry'
                        ? 'text-forest-dark font-semibold'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {activeTab === 'inquiry' && (
                      <motion.span
                        layoutId="concierge-tab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-accent-copper rounded-md shadow-md shadow-accent-copper/30"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-10">Private Dining Inquiry</span>
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  {activeTab === 'reserve' ? (
                    <motion.div
                      key="reserve-panel"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                    >
                      <TableReservationPanel />
                    </motion.div>
                  ) : submittedName ? (
                    <motion.div
                      key="inquiry-success"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="py-8 text-center space-y-4"
                    >
                    <CheckCircle2 className="w-10 h-10 text-accent-copper mx-auto" />
                    <h3 className="type-heading-2 font-medium text-ink">
                      Inquiry Received
                    </h3>
                    <p className="type-body-small text-ink-muted max-w-md mx-auto">
                      Thank you, {submittedName}. Our concierge team has logged
                      your message and will reply within one business day.
                    </p>
                    <div className="pt-2">
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => setSubmittedName(null)}
                      >
                        Send Another Inquiry
                      </Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.form
                    key="inquiry-form"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-5"
                  >
                    <h3 className="type-heading-2 font-medium text-ink">
                      Send a Private Dining Inquiry
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        id="contact-name"
                        label="Full Name"
                        placeholder="Arindam Maity"
                        value={form.name}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                        error={errors.name}
                      />
                      <Input
                        id="contact-email"
                        label="Email Address"
                        type="email"
                        placeholder="guest@example.com"
                        value={form.email}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, email: e.target.value }))
                        }
                        error={errors.email}
                      />
                    </div>

                    <Input
                      id="contact-party"
                      label="Estimated Party Size (Optional)"
                      type="number"
                      min={1}
                      max={40}
                      placeholder="e.g. 6"
                      value={form.partySize}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          partySize: e.target.value,
                        }))
                      }
                      error={errors.partySize}
                    />

                    <Textarea
                      id="contact-message"
                      label="Message"
                      rows={4}
                      placeholder="Share preferred evening dates, tasting preferences, or dietary considerations..."
                      value={form.message}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, message: e.target.value }))
                      }
                      error={errors.message}
                    />

                    <div className="pt-1">
                      <Button type="submit" variant="primary" size="md">
                        Submit Inquiry
                      </Button>
                    </div>
                  </motion.form>
                )}
                </AnimatePresence>
              </Card>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
