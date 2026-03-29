import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const PrivacyPolicy = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 max-w-4xl">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Privacy Policy</h1>
          <p className="text-muted-foreground mb-12">Last updated: March 29, 2026</p>

          <div className="space-y-8 text-foreground/90">
            {/* Introduction */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">1. Introduction</h2>
              <p className="leading-relaxed">
                Welcome to FigCoder, operated by Experta doo, Bosnia and Herzegovina. We are committed to protecting
                your personal information and your right to privacy. This Privacy Policy explains how we collect, use,
                and safeguard your information when you use our website and services.
              </p>
            </section>

            {/* Data We Collect */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">2. Information We Collect</h2>
              <p className="leading-relaxed mb-4">
                We collect information that you voluntarily provide to us when you use our AI-powered planning platform
                or contact us. This includes:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Your name</li>
                <li>Email address</li>
                <li>Company or business name</li>
                <li>Industry information</li>
                <li>Service type selection (Website, UI/UX Design, AI Custom Tools)</li>
                <li>Project goals and requirements</li>
                <li>Target audience description</li>
                <li>Design preferences and technical specifications</li>
              </ul>
            </section>

            {/* How We Use Data */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">3. How We Use Your Information</h2>
              <p className="leading-relaxed mb-4">We use the information we collect to:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Generate your personalized project plan</li>
                <li>Provide service recommendations based on your project type</li>
                <li>Send you your completed plan via email</li>
                <li>Respond to your inquiries and support requests</li>
                <li>Improve our services and user experience</li>
                <li>Communicate important updates about our service</li>
              </ul>
            </section>

            {/* Data Storage */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">4. Data Storage and Security</h2>
              <p className="leading-relaxed">
                Your data is stored securely using industry-standard encryption and security practices. We use secure
                servers and implement appropriate technical measures to protect your personal information from
                unauthorized access, alteration, disclosure, or destruction. Access to your data is restricted to
                authorized personnel only.
              </p>
            </section>

            {/* Your Rights */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">5. Your Rights (GDPR)</h2>
              <p className="leading-relaxed mb-4">
                Under the General Data Protection Regulation (GDPR) and other applicable laws, you have the following
                rights regarding your personal data:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>
                  <strong>Right to Access:</strong> You can request a copy of the personal data we hold about you
                </li>
                <li>
                  <strong>Right to Rectification:</strong> You can request that we correct any inaccurate data
                </li>
                <li>
                  <strong>Right to Erasure:</strong> You can request that we delete your personal data
                </li>
                <li>
                  <strong>Right to Data Portability:</strong> You can request your data in a portable format
                </li>
                <li>
                  <strong>Right to Object:</strong> You can object to the processing of your personal data
                </li>
              </ul>
              <p className="leading-relaxed mt-4">
                To exercise any of these rights, please contact us at hello@figcoder.com.
              </p>
            </section>

            {/* Cookies and localStorage */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">6. Cookies and Local Storage</h2>
              <p className="leading-relaxed">
                We use browser localStorage to temporarily store your session data, allowing you to continue where you
                left off if you return to our site. This data is stored locally on your device and is not transmitted to
                our servers until you complete the process and submit your information. We do not use tracking cookies
                for advertising purposes.
              </p>
            </section>

            {/* Third Parties */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">7. Third-Party Services</h2>
              <p className="leading-relaxed mb-4">
                We use AI services to generate personalized plans based on your input. We may also use third-party
                services for email delivery and hosting. These services are carefully selected and are required to
                maintain the confidentiality and security of your data in accordance with applicable data protection
                laws.
              </p>
            </section>

            {/* Changes */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">8. Changes to This Policy</h2>
              <p className="leading-relaxed">
                We may update this Privacy Policy from time to time. We will notify you of any changes by posting the
                new Privacy Policy on this page and updating the "Last updated" date at the top.
              </p>
            </section>

            {/* Contact */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">9. Contact Us</h2>
              <p className="leading-relaxed mb-4">
                If you have any questions about this Privacy Policy or our data practices, please contact us at:
              </p>
              <div className="mt-4 space-y-1">
                <p className="font-medium">Experta doo</p>
                <p>Glavna br 19</p>
                <p>76313 Brodac, Bijeljina</p>
                <p>Bosnia and Herzegovina</p>
                <p className="mt-3">
                  Email:{" "}
                  <a href="mailto:hello@figcoder.com" className="text-primary hover:underline">
                    hello@figcoder.com
                  </a>
                </p>
                <p>
                  Phone:{" "}
                  <a href="tel:+38766139931" className="text-primary hover:underline">
                    +387 66 139 931
                  </a>
                </p>
                <p className="mt-3 text-sm">JIB: 4404999030007</p>
                <p className="text-sm">PIB: 404999030007</p>
              </div>
            </section>

            {/* Governing Law */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">10. Governing Law</h2>
              <p className="leading-relaxed">
                This Privacy Policy is governed by and construed in accordance with the laws of Bosnia and Herzegovina.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
