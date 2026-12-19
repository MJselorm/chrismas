"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Gift,
  HandHeart,
  Heart,
  HeartHandshake,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TreePine,
  Users,
  X,
} from "lucide-react";
import {
  FormEvent,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { GuestDashboard } from "@/components/GuestDashboard";
import { SiteFooter, SiteHeader, ToastBanner } from "@/components/SiteChrome";
import type { GuestProfilePublicDTO, WishCategory, WishDTO } from "@/lib/types";

type View = "home" | "explore" | "submit" | "wall" | "community" | "dashboard";
type CategoryFilter = "All wishes" | WishCategory;

const categories: CategoryFilter[] = [
  "All wishes",
  "Food",
  "Clothing",
  "School supplies",
  "Gifts",
  "Experiences",
  "Other",
];

const impactNotes = [
  { number: "2,480", label: "wishes made brighter", icon: Sparkles },
  { number: "£86k", label: "of kindness shared", icon: Heart },
  { number: "1,200+", label: "good neighbours", icon: Users },
];

function WishCard({
  wish,
  onFulfil,
  onToggleSave,
}: {
  wish: WishDTO;
  onFulfil: (wish: WishDTO) => void;
  onToggleSave: (wish: WishDTO) => void;
}) {
  return (
    <article className="wish-card">
      <div
        className="wish-image"
        style={{ backgroundImage: `url("${wish.image}")` }}
      >
        <span className="wish-category">{wish.category}</span>
        <button
          className={`save-button ${wish.isSaved ? "save-active" : ""}`}
          aria-label={wish.isSaved ? "Remove saved wish" : "Save wish"}
          aria-pressed={wish.isSaved}
          onClick={() => onToggleSave(wish)}
        >
          <Heart size={17} fill={wish.isSaved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="wish-card-body">
        <div className="wish-byline">
          <span className="avatar">{wish.name.slice(0, 1)}</span> A wish from{" "}
          {wish.name}
        </div>
        <h3>{wish.title}</h3>
        <p>{wish.description}</p>
        <div className="wish-meta">
          <span>
            <MapPin size={14} /> {wish.location}
          </span>
          <strong>£{wish.amount}</strong>
        </div>
        <div className="progress-copy">
          <span>
            {wish.progress
              ? `${wish.progress}% there — thank you!`
              : "Ready for a little magic"}
          </span>
          <span>{wish.status}</span>
        </div>
        <div className="progress-track">
          <span style={{ width: `${wish.progress}%` }} />
        </div>
        <button
          className="card-fulfil"
          onClick={() => onFulfil(wish)}
          disabled={wish.progress >= 100}
        >
          {wish.progress >= 100
            ? "This wish is fulfilled"
            : "Help make it happen"}{" "}
          <ArrowUpRight size={16} />
        </button>
      </div>
    </article>
  );
}

function WishBridgeContent() {
  const searchParams = useSearchParams();
  const [view, setView] = useState<View>("home");
  const [wishes, setWishes] = useState<WishDTO[]>([]);
  const [guest, setGuest] = useState<GuestProfilePublicDTO | null>(null);
  const [activeCategory, setActiveCategory] =
    useState<CategoryFilter>("All wishes");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [selectedWish, setSelectedWish] = useState<WishDTO | null>(null);
  const [contribution, setContribution] = useState<number | "remaining">(25);
  const [submittingWish, setSubmittingWish] = useState(false);
  const [contributing, setContributing] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 3800);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Sync ?view= query param on load / navigation from Memory Tree routes
  useEffect(() => {
    const paramView = searchParams.get("view");
    if (
      paramView === "home" ||
      paramView === "explore" ||
      paramView === "submit" ||
      paramView === "wall" ||
      paramView === "community" ||
      paramView === "dashboard"
    ) {
      setView(paramView);
      setSelectedWish(null);
    }
  }, [searchParams]);

  // Auto-recognize guest & load persisted wishes
  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [guestRes, wishesRes] = await Promise.all([
          fetch("/api/guest", { cache: "no-store" }),
          fetch("/api/wishes", { cache: "no-store" }),
        ]);
        if (active && guestRes.ok) {
          const g = await guestRes.json();
          setGuest(g.guest);
        }
        if (active && wishesRes.ok) {
          const w = await wishesRes.json();
          setWishes(w.wishes ?? []);
        }
      } catch {
        // Keep app interactive even if initial fetch hits a transient error
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const returningBannerText = useMemo(() => {
    if (!guest?.isReturningVisitor) return null;
    if (guest.displayName.trim()) {
      return `Welcome back, ${guest.displayName.trim()}! Your Christmas memories are waiting.`;
    }
    return "Welcome back! Your Christmas memories are waiting.";
  }, [guest]);

  const filteredWishes = useMemo(() => {
    const query = search.trim().toLowerCase();
    return wishes.filter((wish) => {
      const matchesCategory =
        activeCategory === "All wishes" || wish.category === activeCategory;
      const matchesSearch =
        !query ||
        `${wish.name} ${wish.title} ${wish.description} ${wish.location} ${wish.category}`
          .toLowerCase()
          .includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, search, wishes]);

  function navigate(next: View) {
    setView(next);
    setSelectedWish(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openWish(wish: WishDTO) {
    setSelectedWish(wish);
    setContribution(25);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleSaveWish(wish: WishDTO) {
    try {
      const res = await fetch(`/api/wishes/${wish.id}/save`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Save failed");
      const json = await res.json();
      setWishes((current) =>
        current.map((item) =>
          item.id === wish.id ? { ...item, isSaved: Boolean(json.saved) } : item,
        ),
      );
      showToast(
        json.saved
          ? `Saved "${wish.title}" to your dashboard.`
          : "Removed from your saved wishes.",
      );
    } catch {
      showToast("Could not update saved wish right now.");
    }
  }

  async function fulfilWish(wish: WishDTO) {
    setContributing(true);
    try {
      const res = await fetch(`/api/wishes/${wish.id}/contribute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: contribution }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not record contribution.");
        return;
      }
      const updated = json.wish as WishDTO;
      setWishes((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setSelectedWish(null);
      showToast(
        updated.progress >= 100
          ? `You helped make ${wish.name}'s wish come true. Added to your dashboard!`
          : `Your £${json.contributedAmount} gift is helping make ${wish.name}'s Christmas brighter.`,
      );
    } catch {
      showToast("Could not process contribution right now.");
    } finally {
      setContributing(false);
    }
  }

  async function submitWish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const title = String(form.get("title") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const firstName = String(form.get("firstName") ?? "").trim();
    const location = String(form.get("location") ?? "").trim();
    const category = String(form.get("category") ?? "").trim();
    const budget = Number(form.get("budget"));
    const privacy = String(form.get("privacy") ?? "first-name");
    const photoFile = form.get("photo");

    if (!title || !description || !firstName || !budget || budget < 1) {
      showToast("Please check the required fields and estimated cost.");
      return;
    }

    setSubmittingWish(true);
    try {
      let imageUrl = "";
      if (photoFile instanceof File && photoFile.size > 0) {
        const uploadData = new FormData();
        uploadData.append("file", photoFile);
        const upRes = await fetch("/api/upload", {
          method: "POST",
          body: uploadData,
        });
        if (upRes.ok) {
          const upJson = await upRes.json();
          imageUrl = upJson.url || "";
        } else {
          const errJson = await upRes.json().catch(() => ({}));
          showToast(errJson.error || "Photo upload failed. Submitting without photo.");
        }
      }

      const res = await fetch("/api/wishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          firstName,
          location,
          category,
          budget,
          privacy,
          imageUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Could not submit your wish.");
        return;
      }

      setWishes((current) => [...current, json.wish as WishDTO]);
      showToast(
        "Your wish is safely saved and linked to your guest dashboard for review!",
      );
      formElement.reset();
    } catch {
      showToast("Network error while submitting your wish.");
    } finally {
      setSubmittingWish(false);
    }
  }

  async function pledgeVolunteer() {
    try {
      const res = await fetch("/api/volunteer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Community gift-wrapping & local delivery",
          description: "Helping prepare and deliver local Christmas wishes.",
          hours: 2.5,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      showToast(
        "Thanks for volunteering! We've saved this pledge in your dashboard.",
      );
    } catch {
      showToast("Could not save volunteer pledge right now.");
    }
  }

  const publicWishes = wishes.filter((w) => w.status !== "Pending review");
  const featuredWishes = publicWishes.slice(0, 3);

  return (
    <main>
      <SiteHeader
        active={view}
        onNavigateView={navigate}
        returningLabel={returningBannerText}
      />

      {selectedWish ? (
        <section className="detail-page page-shell">
          <button
            className="back-link"
            onClick={() => setSelectedWish(null)}
          >
            <ArrowLeft size={16} /> Back to wishes
          </button>
          <div className="detail-grid">
            <div
              className="detail-photo"
              style={{ backgroundImage: `url("${selectedWish.image}")` }}
            >
              <span className="wish-category">{selectedWish.category}</span>
            </div>
            <div className="detail-content">
              <span className="eyebrow">A LITTLE CHRISTMAS WISH</span>
              <h1>{selectedWish.title}</h1>
              <div className="wish-byline">
                <span className="avatar">{selectedWish.name.slice(0, 1)}</span>{" "}
                Shared by {selectedWish.name}{" "}
                <span className="verified">
                  <ShieldCheck size={14} /> Identity protected
                </span>
              </div>
              <p>
                {selectedWish.story} {selectedWish.description}
              </p>
              <div className="detail-cost">
                <span>Estimated cost</span>
                <strong>£{selectedWish.amount}</strong>
              </div>
              <div className="detail-cost">
                <span>
                  <MapPin size={15} /> Community
                </span>
                <strong>{selectedWish.location}</strong>
              </div>
              <div className="progress-copy">
                <span>Community kindness</span>
                <span>{selectedWish.progress}%</span>
              </div>
              <div className="progress-track detail-progress">
                <span style={{ width: `${selectedWish.progress}%` }} />
              </div>
              <span className="contribution-label">Choose a contribution</span>
              <div className="contribution-options">
                {[10, 25].map((amount) => (
                  <button
                    key={amount}
                    className={
                      contribution === amount ? "contribution-active" : ""
                    }
                    onClick={() => setContribution(amount)}
                  >
                    £{amount}
                  </button>
                ))}
                <button
                  className={
                    contribution === "remaining" ? "contribution-active" : ""
                  }
                  onClick={() => setContribution("remaining")}
                >
                  Full wish · £
                  {Math.max(
                    selectedWish.amount -
                      Math.ceil(
                        (selectedWish.amount * selectedWish.progress) / 100,
                      ),
                    0,
                  )}
                </button>
              </div>
              <button
                className="primary-button detail-button"
                onClick={() => fulfilWish(selectedWish)}
                disabled={contributing}
              >
                <HeartHandshake size={18} />
                {contributing
                  ? "Saving your gift…"
                  : contribution === "remaining"
                    ? "Fulfil the remaining wish"
                    : `Contribute £${contribution}`}
              </button>
              <span className="privacy-note">
                <ShieldCheck size={15} /> Saved automatically to your private
                guest dashboard — no account required.
              </span>
            </div>
          </div>
        </section>
      ) : view === "home" ? (
        <>
          <section className="hero">
            <div className="hero-glow" />
            <div className="hero-content">
              <div className="hero-copy">
                <div className="hero-tag">
                  <span className="tag-star">✳</span> A season for showing up
                </div>
                <h1>
                  Make someone&apos;s
                  <br />
                  <em>Christmas.</em>
                </h1>
                <p className="hero-intro">
                  Every wish tells a story. Every act of kindness can change how
                  someone remembers this season. Let&apos;s make a little magic
                  together.
                </p>
                <div className="hero-buttons">
                  <button
                    className="primary-button"
                    onClick={() => navigate("submit")}
                  >
                    Share a wish <ArrowRight size={17} />
                  </button>
                  <button
                    className="secondary-button"
                    onClick={() => navigate("explore")}
                  >
                    <Heart size={17} /> Fulfil a wish
                  </button>
                </div>
                <div className="hero-note">
                  <div className="tiny-avatars">
                    <span>A</span>
                    <span>M</span>
                    <span>J</span>
                    <span>+</span>
                  </div>
                  <span>
                    <strong>1,200+ people</strong> are making Christmas brighter
                  </span>
                </div>
              </div>
              <div className="hero-art">
                <div className="photo-collage">
                  <div className="photo-large" />
                  <div className="photo-small" />
                  <div className="ornament ornament-one">✳</div>
                  <div className="ornament ornament-two">✦</div>
                  <div className="photo-caption">
                    <span className="caption-heart">
                      <Heart size={18} fill="currentColor" />
                    </span>
                    <span>
                      <strong>A little wish.</strong>
                      <br />A lot of love.
                    </span>
                  </div>
                </div>
                <div className="floating-note">
                  <span className="floating-icon">
                    <Gift size={20} />
                  </span>
                  <span>
                    <strong>One wish at a time</strong>
                    <small>Kindness lives here</small>
                  </span>
                  <Sparkles className="floating-sparkle" size={18} />
                </div>
                <span className="hero-snow snow-a">✳</span>
                <span className="hero-snow snow-b">✦</span>
              </div>
            </div>
            <div className="hero-footer">
              <span>
                One Wish. One Act of Kindness. One Unforgettable Christmas.
              </span>
              <ArrowDownRight size={18} />
            </div>
          </section>

          <section className="impact-strip page-shell">
            <div className="impact-intro">
              <span className="eyebrow">KINDNESS, IN ACTION</span>
              <p>
                Real wishes. Real people.
                <br />A community that cares.
              </p>
            </div>
            {impactNotes.map(({ number, label, icon: Icon }) => (
              <div className="impact-stat" key={label}>
                <span className="stat-icon">
                  <Icon size={19} />
                </span>
                <div>
                  <strong>{number}</strong>
                  <span>{label}</span>
                </div>
              </div>
            ))}
            <button
              className="impact-link"
              onClick={() => navigate("community")}
            >
              Our growing impact <ArrowUpRight size={16} />
            </button>
          </section>

          {/* Subtle Memory Tree Feature Spotlight */}
          <section className="home-tree-spotlight page-shell">
            <div className="home-tree-copy">
              <span className="eyebrow">NEW · CHRISTMAS MEMORY TREE</span>
              <h2>
                Every memory deserves
                <br />
                <em>a place on the tree.</em>
              </h2>
              <p>
                Create a personalized digital Christmas tree and invite family
                and friends to hang messages, wishes, and photos — no account or
                sign-up needed.
              </p>
              <div className="hero-buttons">
                <Link href="/memory-tree/create" className="primary-button">
                  <TreePine size={16} /> Create My Tree
                </Link>
                <Link href="/memory-tree" className="secondary-button">
                  Explore Memory Trees <ArrowRight size={15} />
                </Link>
              </div>
            </div>
            <div className="home-tree-visual" aria-hidden="true">
              <div className="mini-tree-badge">
                <Sparkles size={15} />
                <span>Share one link · Decorate together</span>
              </div>
              <div className="home-tree-silhouette">
                <div className="ht-star">★</div>
                <div className="ht-tier ht-t1" />
                <div className="ht-tier ht-t2" />
                <div className="ht-tier ht-t3" />
                <div className="ht-trunk" />
                <span className="ht-dot d1" />
                <span className="ht-dot d2" />
                <span className="ht-dot d3" />
                <span className="ht-dot d4" />
                <span className="ht-dot d5" />
                <span className="ht-dot d6" />
              </div>
            </div>
          </section>

          <section className="featured-section section-pad">
            <div className="section-heading page-shell">
              <div>
                <span className="eyebrow">A FEW WISHES, A LOT OF HEART</span>
                <h2>
                  Little things.
                  <br />
                  <em>Big Christmas feelings.</em>
                </h2>
              </div>
              <div className="section-heading-side">
                <p>
                  Behind every wish is a neighbour, a family, a moment that
                  could feel a little lighter.
                </p>
                <button
                  className="text-link"
                  onClick={() => navigate("explore")}
                >
                  Explore all wishes <ArrowRight size={16} />
                </button>
              </div>
            </div>
            <div className="wish-grid page-shell">
              {featuredWishes.map((wish) => (
                <WishCard
                  key={wish.id}
                  wish={wish}
                  onFulfil={openWish}
                  onToggleSave={toggleSaveWish}
                />
              ))}
            </div>
            <div className="center-link">
              <button
                className="outline-button"
                onClick={() => navigate("explore")}
              >
                Meet all the wishes <ArrowRight size={16} />
              </button>
            </div>
          </section>

          <section className="how-section">
            <div className="page-shell how-inner">
              <div className="how-copy">
                <span className="eyebrow">SIMPLE AS A LITTLE KINDNESS</span>
                <h2>
                  Good things happen
                  <br />
                  <em>when we show up.</em>
                </h2>
                <p>
                  No grand gestures needed. Just people, wishes, and the lovely
                  things that happen when they find each other.
                </p>
                <button
                  className="text-link"
                  onClick={() => navigate("community")}
                >
                  Come be part of it <ArrowRight size={16} />
                </button>
              </div>
              <div className="steps">
                <div className="step">
                  <span className="step-number">01</span>
                  <span className="step-icon">
                    <BookOpen size={22} />
                  </span>
                  <div>
                    <h3>A wish is shared</h3>
                    <p>
                      Someone shares something that would make their Christmas
                      feel more special.
                    </p>
                  </div>
                </div>
                <div className="step">
                  <span className="step-number">02</span>
                  <span className="step-icon">
                    <HeartHandshake size={22} />
                  </span>
                  <div>
                    <h3>A neighbour steps in</h3>
                    <p>
                      Find a wish that speaks to you and choose a way to make it
                      happen.
                    </p>
                  </div>
                </div>
                <div className="step">
                  <span className="step-number">03</span>
                  <span className="step-icon">
                    <Sparkles size={22} />
                  </span>
                  <div>
                    <h3>A little magic happens</h3>
                    <p>
                      We connect the dots safely, and a simple act becomes a
                      lasting memory.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="wall-preview section-pad page-shell">
            <div className="wall-copy">
              <span className="eyebrow">THE CHRISTMAS WALL</span>
              <h2>
                Kindness looks
                <br />
                <em>good on you.</em>
              </h2>
              <p>
                Little notes of thanks, moments of joy, and proof that showing
                up for each other still matters.
              </p>
              <button className="text-link" onClick={() => navigate("wall")}>
                Wander the wall <ArrowRight size={16} />
              </button>
            </div>
            <div className="wall-gallery">
              <div className="wall-polaroid polaroid-one">
                <div className="polaroid-photo photo-thanks">
                  <span>
                    thank
                    <br />
                    you!
                  </span>
                </div>
                <p>A little love, sent your way ♡</p>
              </div>
              <div className="wall-polaroid polaroid-two">
                <div className="polaroid-photo photo-tree">
                  <span>
                    ✦
                    <br />
                    <small>made with love</small>
                  </span>
                </div>
                <p>From our home to yours</p>
              </div>
              <div className="wall-polaroid polaroid-three">
                <div className="polaroid-photo photo-table">
                  <span>♥</span>
                </div>
                <p>Together is the best place</p>
              </div>
              <div className="wall-stamp">
                <Star size={15} fill="currentColor" /> GOOD THINGS GROW HERE
              </div>
            </div>
          </section>

          <section className="quote-section">
            <div className="quote-stars">✳　✦　✧</div>
            <span className="eyebrow">A LITTLE NOTE FROM THE COMMUNITY</span>
            <blockquote>
              “It wasn&apos;t just a warm coat.
              <br />
              It was knowing someone was thinking of us.”
            </blockquote>
            <p>— A wish shared in East London</p>
          </section>

          <section className="join-banner page-shell">
            <div>
              <span className="eyebrow">THERE&apos;S ROOM FOR YOU HERE</span>
              <h2>
                Be someone&apos;s
                <br />
                <em>Christmas story.</em>
              </h2>
              <p>
                One small thing from you could mean the whole world to someone
                else.
              </p>
            </div>
            <div className="join-actions">
              <button
                className="primary-button"
                onClick={() => navigate("explore")}
              >
                Find a wish to fulfil <ArrowRight size={17} />
              </button>
              <button
                className="join-sub-link"
                onClick={() => navigate("submit")}
              >
                Or share a wish of your own
              </button>
            </div>
            <div className="banner-sparkle">✳</div>
          </section>
        </>
      ) : view === "explore" ? (
        <section className="page-shell inner-page">
          <div className="page-heading">
            <span className="eyebrow">A LITTLE KINDNESS GOES A LONG WAY</span>
            <h1>
              Find a wish.
              <br />
              <em>Make it matter.</em>
            </h1>
            <p>
              Every wish is a chance to help someone feel seen, supported, and a
              little more hopeful this Christmas.
            </p>
          </div>
          <div className="explore-toolbar">
            <div className="search-box">
              <Search size={18} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search wishes or locations"
                aria-label="Search wishes or locations"
              />
            </div>
            <div className="sort-label">
              <span>{filteredWishes.length} wishes to explore</span>
              <button
                onClick={() => {
                  setSearch("");
                  setActiveCategory("All wishes");
                }}
              >
                Clear filters <X size={14} />
              </button>
            </div>
          </div>
          <div className="category-pills">
            {categories.map((category) => (
              <button
                key={category}
                className={activeCategory === category ? "pill-active" : ""}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
          {filteredWishes.length ? (
            <div className="wish-grid explore-grid">
              {filteredWishes.map((wish) => (
                <WishCard
                  key={wish.id}
                  wish={wish}
                  onFulfil={openWish}
                  onToggleSave={toggleSaveWish}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">
                <Search size={23} />
              </span>
              <h2>No wishes found just yet</h2>
              <p>
                Try a different search, or clear your filters to see all the
                wishes.
              </p>
              <button
                className="outline-button"
                onClick={() => {
                  setSearch("");
                  setActiveCategory("All wishes");
                }}
              >
                Show all wishes
              </button>
            </div>
          )}
          <div className="explore-note">
            <ShieldCheck size={17} />
            <span>
              Every wish is thoughtfully reviewed. Recipient details stay
              private, always.
            </span>
          </div>
        </section>
      ) : view === "submit" ? (
        <section className="page-shell inner-page submit-page">
          <div className="page-heading">
            <span className="eyebrow">YOU&apos;RE IN A SAFE PLACE</span>
            <h1>
              Share a little
              <br />
              <em>Christmas hope.</em>
            </h1>
            <p>
              There&apos;s no wish too small. Tell us what would make the season
              brighter for you or someone you care about.
            </p>
          </div>
          <form className="wish-form" onSubmit={submitWish}>
            <div className="form-top">
              <span className="form-step">YOUR WISH, YOUR WAY</span>
              <span className="form-protect">
                <ShieldCheck size={16} /> Your details stay private
              </span>
            </div>
            <label>
              What&apos;s the wish?{" "}
              <input
                name="title"
                required
                maxLength={90}
                placeholder="A warm coat for winter walks"
              />
            </label>
            <label>
              Tell us a little more{" "}
              <textarea
                name="description"
                required
                maxLength={600}
                rows={4}
                placeholder="What would this mean to you or the person you’re sharing for?"
              />
            </label>
            <div className="form-row">
              <label>
                Category{" "}
                <span className="select-wrap">
                  <select name="category" defaultValue="" required>
                    <option value="" disabled>
                      Choose a category
                    </option>
                    {categories.slice(1).map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                  <ChevronDown size={16} />
                </span>
              </label>
              <label>
                Estimated cost (£){" "}
                <input
                  name="budget"
                  type="number"
                  min="1"
                  max="2000"
                  required
                  placeholder="e.g. 40"
                />
              </label>
            </div>
            <div className="form-row">
              <label>
                First name or anonymous label{" "}
                <input
                  name="firstName"
                  required
                  maxLength={40}
                  defaultValue={guest?.displayName || ""}
                  placeholder="First name or “A local family”"
                />
              </label>
              <label>
                Town or area{" "}
                <input
                  name="location"
                  maxLength={60}
                  placeholder="e.g. Bristol"
                />
              </label>
            </div>
            <fieldset className="privacy-options">
              <legend>How should we show your wish?</legend>
              <label>
                <input
                  type="radio"
                  name="privacy"
                  value="first-name"
                  defaultChecked
                />{" "}
                First name only
              </label>
              <label>
                <input type="radio" name="privacy" value="anonymous" /> Keep me
                anonymous
              </label>
            </fieldset>
            <label className="upload-field">
              Add a photo{" "}
              <span>
                Optional. Uploaded photos have public links; only share images
                you have permission to publish, never private documents or
                sensitive recipient photos.
              </span>
              <input name="photo" type="file" accept="image/*" />
            </label>
            <div className="form-safety">
              <ShieldCheck size={18} />
              <p>
                A real person on our community team reviews each wish before it
                appears. Your wish is linked privately to your guest dashboard
                so you can track it without creating an account.
              </p>
            </div>
            <button
              className="primary-button form-submit"
              type="submit"
              disabled={submittingWish}
            >
              {submittingWish
                ? "Submitting wish…"
                : "Send my wish for review"}{" "}
              <ArrowRight size={17} />
            </button>
          </form>
        </section>
      ) : view === "wall" ? (
        <section className="page-shell inner-page wall-page">
          <div className="page-heading">
            <span className="eyebrow">A WALL FULL OF WARMTH</span>
            <h1>
              Look what we
              <br />
              <em>made together.</em>
            </h1>
            <p>
              Every fulfilled wish leaves a little more light in the world. Here
              are a few notes from the people who made it happen.
            </p>
          </div>
          <div className="wall-note-grid">
            <article className="wall-note note-cream">
              <span className="note-heart">♡</span>
              <span className="note-label">A NOTE OF THANKS</span>
              <blockquote>
                “My little girl picked out her first ever storybook. She&apos;s
                read it every night since.”
              </blockquote>
              <span className="note-from">
                — A parent in Bristol <span>♡</span>
              </span>
              <Sparkles className="note-sparkle" size={18} />
            </article>
            <article className="wall-note note-green">
              <span className="note-label">KINDNESS IN ACTION</span>
              <div className="wall-big-symbol">✳</div>
              <blockquote>
                Warm feet, happy walks, and one very proud pair of new boots.
              </blockquote>
              <span className="note-from">— Shared with love in Leeds</span>
            </article>
            <article className="wall-note note-photo">
              <div className="wall-photo" />
              <div className="photo-note">
                <span>THE BEST THING?</span>
                <p>Having everyone around the table.</p>
                <small>— A Christmas dinner in Manchester</small>
              </div>
            </article>
            <article className="wall-note note-red">
              <span className="note-label">FROM ONE NEIGHBOUR TO ANOTHER</span>
              <blockquote>
                “Thank you for making a hard year feel a little softer.”
              </blockquote>
              <span className="note-star">✦</span>
              <span className="note-from">— Someone who felt the love</span>
            </article>
            <article className="wall-note note-books">
              <div className="book-stack">
                <span />
                <span />
                <span />
              </div>
              <div>
                <span className="note-label">A STORY TO SHARE</span>
                <blockquote>
                  “He read every book before the holidays were even over.”
                </blockquote>
                <span className="note-from">— Leo&apos;s family, Bristol</span>
              </div>
            </article>
            <article className="wall-note note-thanks">
              <span className="note-label">YOU MAKE THIS POSSIBLE</span>
              <div className="thanks-script">
                thank
                <br />
                you <span>♡</span>
              </div>
              <p>To every person who chose kindness this season.</p>
            </article>
          </div>
          <div className="wall-bottom">
            <span>Have a little kindness to share?</span>
            <button
              className="outline-button"
              onClick={() => navigate("explore")}
            >
              Find your wish <ArrowRight size={16} />
            </button>
          </div>
        </section>
      ) : view === "community" ? (
        <section className="page-shell inner-page community-page">
          <div className="page-heading">
            <span className="eyebrow">THERE&apos;S A PLACE FOR YOU HERE</span>
            <h1>
              Give a little.
              <br />
              <em>Get a lot back.</em>
            </h1>
            <p>
              Christmas feels brighter when we make it brighter together. Find a
              way to show up that feels right for you.
            </p>
          </div>
          <div className="involve-grid">
            <article className="involve-card">
              <span className="involve-icon">
                <Gift size={24} />
              </span>
              <span className="eyebrow">GIVE SOMETHING LOVELY</span>
              <h2>Give a gift</h2>
              <p>
                Find a wish you love and contribute a gift, school supplies,
                warm clothes, or a family experience.
              </p>
              <button
                className="text-link"
                onClick={() => navigate("explore")}
              >
                Find a wish <ArrowRight size={16} />
              </button>
            </article>
            <article className="involve-card involve-featured">
              <span className="involve-icon">
                <HandHeart size={24} />
              </span>
              <span className="eyebrow">GIVE A LITTLE TIME</span>
              <h2>Be a good neighbour</h2>
              <p>
                Help us sort donations, pack wishes, or make local deliveries
                with one of our community partners.
              </p>
              <button className="text-link" onClick={pledgeVolunteer}>
                Pledge volunteer hours <ArrowRight size={16} />
              </button>
            </article>
            <article className="involve-card">
              <span className="involve-icon">
                <TreePine size={24} />
              </span>
              <span className="eyebrow">SHARE MEMORIES</span>
              <h2>Start a Memory Tree</h2>
              <p>
                Bring friends, family, or neighbours together around a digital
                Christmas tree filled with notes and photos.
              </p>
              <Link href="/memory-tree/create" className="text-link">
                Build your tree <ArrowRight size={16} />
              </Link>
            </article>
          </div>
          <div className="community-impact">
            <div>
              <span className="eyebrow">GOOD THINGS GROW TOGETHER</span>
              <h2>
                This is what kindness
                <br />
                <em>looks like.</em>
              </h2>
            </div>
            {impactNotes.map(({ number, label }) => (
              <div className="community-stat" key={label}>
                <strong>{number}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <div className="trust-panel">
            <ShieldCheck size={24} />
            <div>
              <strong>Good hearts deserve a safe place to give.</strong>
              <p>
                Our community partners review each wish. We never publish
                contact details, and contributions are coordinated thoughtfully.
              </p>
            </div>
          </div>
        </section>
      ) : (
        <GuestDashboard
          onExplore={() => navigate("explore")}
          onSubmitWish={() => navigate("submit")}
          onToast={showToast}
          onGuestUpdated={(name) =>
            setGuest((prev) => (prev ? { ...prev, displayName: name } : prev))
          }
        />
      )}

      <SiteFooter onNavigateView={navigate} onToast={showToast} />
      <ToastBanner message={toast} onClose={() => setToast("")} />
    </main>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <main className="page-shell inner-page">
          <div className="empty-state">
            <h2>Loading Christmas Wish Bridge…</h2>
          </div>
        </main>
      }
    >
      <WishBridgeContent />
    </Suspense>
  );
}
