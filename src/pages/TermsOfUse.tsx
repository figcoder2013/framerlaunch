import { useEffect } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const TermsOfUse = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 max-w-4xl">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">Terms of Use</h1>
          <p className="text-muted-foreground mb-12">Last updated: March 29, 2026</p>

          <div className="space-y-8 text-foreground/90">
            {/* Acceptance */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">1. Acceptance of Terms</h2>
              <p className="leading-relaxed">
                By accessing and using FigCoder (the "Service"), you accept and agree to be bound by the terms and
                conditions outlined in this agreement. If you do not agree to these terms, please do not use our
                Service. FigCoder is a product operated by Experta doo.
              </p>
            </section>

            {/* Description of Service */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">2. Description of Service</h2>
              <p className="leading-relaxed">
                FigCoder provides an AI-powered planning platform for websites, UI/UX design, and AI custom tools. Our
                Service generates personalized project plans based on the information you provide through our
                interactive process. Plans are delivered to you via email at no cost. The Service helps you define
                project requirements, understand implementation options, and connect with our team for realization.
              </p>
            </section>

            {/* Acceptable Use */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">3. Acceptable Use</h2>
              <p className="leading-relaxed mb-4">When using our Service, you agree to:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Provide accurate and truthful information</li>
                <li>Use the Service only for lawful purposes</li>
                <li>Not attempt to gain unauthorized access to our systems</li>
                <li>Not use the Service to send spam or malicious content</li>
                <li>Not impersonate others or misrepresent your affiliation</li>
                <li>Not interfere with or disrupt the Service</li>
              </ul>
            </section>

            {/* Intellectual Property */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">4. Intellectual Property</h2>
              <p className="leading-relaxed mb-4">
                The FigCoder name, logo, website design, and all related materials are the intellectual property of
                Experta doo. You may not copy, modify, distribute, or reproduce any part of our Service without prior
                written consent.
              </p>
              <p className="leading-relaxed">
                The project plan generated for you through our Service is provided for your personal or business use.
                You retain ownership of the content and ideas you provide, and you are free to use the generated plan as
                you see fit.
              </p>
            </section>

            {/* Disclaimer */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">5. Disclaimer of Warranties</h2>
              <p className="leading-relaxed mb-4">
                The Service is provided "as is" and "as available" without any warranties of any kind, either express or
                implied. We do not guarantee that the Service will be uninterrupted, secure, or error-free.
              </p>
              <p className="leading-relaxed">
                The generated project plans are AI-powered suggestions and recommendations based on the information you
                provide. We make no guarantees about the accuracy, completeness, or suitability of these plans for your
                specific needs. You are responsible for evaluating and validating any recommendations before
                implementation.
              </p>
            </section>

            {/* Limitation of Liability */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">6. Limitation of Liability</h2>
              <p className="leading-relaxed">
                To the fullest extent permitted by law, Experta doo and its affiliates shall not be liable for any
                indirect, incidental, special, consequential, or punitive damages, including but not limited to loss of
                profits, data, or business opportunities, arising from your use of the Service or any decisions made
                based on the generated project plans.
              </p>
            </section>

            {/* Indemnification */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">7. Indemnification</h2>
              <p className="leading-relaxed">
                You agree to indemnify and hold harmless Experta doo, its officers, directors, employees, and agents
                from any claims, damages, losses, or expenses arising from your use of the Service or violation of these
                Terms.
              </p>
            </section>

            {/* Modifications */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">8. Modifications to Terms</h2>
              <p className="leading-relaxed">
                We reserve the right to modify these Terms of Use at any time. Changes will be effective immediately
                upon posting to this page. Your continued use of the Service after any changes constitutes acceptance of
                the new terms. We encourage you to review these Terms periodically.
              </p>
            </section>

            {/* Termination */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">9. Termination</h2>
              <p className="leading-relaxed">
                We reserve the right to terminate or suspend access to our Service immediately, without prior notice,
                for any conduct that we believe violates these Terms or is harmful to other users, us, or third parties.
              </p>
            </section>

            {/* Governing Law */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">10. Governing Law</h2>
              <p className="leading-relaxed">
                These Terms shall be governed by and construed in accordance with the laws of Bosnia and Herzegovina,
                without regard to conflict of law principles.
              </p>
            </section>

            {/* Contact */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">11. Contact Us</h2>
              <p className="leading-relaxed mb-4">
                If you have any questions about these Terms of Use, please contact us at:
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
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default TermsOfUse;
