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
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Terms of Use
          </h1>
          <p className="text-muted-foreground mb-12">
            Last updated: February 3, 2025
          </p>

          <div className="space-y-8 text-foreground/90">
            {/* Acceptance */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">1. Acceptance of Terms</h2>
              <p className="leading-relaxed">
                By accessing and using FramerLaunch (the "Service"), you accept and agree to be 
                bound by the terms and conditions outlined in this agreement. If you do not agree 
                to these terms, please do not use our Service. FramerLaunch is a product developed 
                by FigCoder.
              </p>
            </section>

            {/* Description of Service */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">2. Description of Service</h2>
              <p className="leading-relaxed">
                FramerLaunch provides a free web plan generator tool that helps businesses and 
                individuals define their website requirements before building. Our Service 
                generates a personalized website plan based on the information you provide 
                through our interactive wizard. This plan is delivered to you via email at 
                no cost.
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
                The FramerLaunch name, logo, website design, and all related materials are 
                the intellectual property of FigCoder. You may not copy, modify, distribute, 
                or reproduce any part of our Service without prior written consent.
              </p>
              <p className="leading-relaxed">
                The web plan generated for you through our Service is provided for your 
                personal or business use. You retain ownership of the content and ideas 
                you provide, and you are free to use the generated plan as you see fit.
              </p>
            </section>

            {/* Disclaimer */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">5. Disclaimer of Warranties</h2>
              <p className="leading-relaxed">
                The Service is provided "as is" and "as available" without any warranties 
                of any kind, either express or implied. We do not guarantee that the Service 
                will be uninterrupted, secure, or error-free. The generated web plans are 
                suggestions and recommendations based on the information you provide, and 
                we make no guarantees about the accuracy or suitability of these plans for 
                your specific needs.
              </p>
            </section>

            {/* Limitation of Liability */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">6. Limitation of Liability</h2>
              <p className="leading-relaxed">
                To the fullest extent permitted by law, FigCoder and its affiliates shall not 
                be liable for any indirect, incidental, special, consequential, or punitive 
                damages, including but not limited to loss of profits, data, or business 
                opportunities, arising from your use of the Service or any decisions made 
                based on the generated web plans.
              </p>
            </section>

            {/* Indemnification */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">7. Indemnification</h2>
              <p className="leading-relaxed">
                You agree to indemnify and hold harmless FigCoder, its officers, directors, 
                employees, and agents from any claims, damages, losses, or expenses arising 
                from your use of the Service or violation of these Terms.
              </p>
            </section>

            {/* Modifications */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">8. Modifications to Terms</h2>
              <p className="leading-relaxed">
                We reserve the right to modify these Terms of Use at any time. Changes will 
                be effective immediately upon posting to this page. Your continued use of 
                the Service after any changes constitutes acceptance of the new terms. We 
                encourage you to review these Terms periodically.
              </p>
            </section>

            {/* Termination */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">9. Termination</h2>
              <p className="leading-relaxed">
                We reserve the right to terminate or suspend access to our Service immediately, 
                without prior notice, for any conduct that we believe violates these Terms or 
                is harmful to other users, us, or third parties.
              </p>
            </section>

            {/* Governing Law */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">10. Governing Law</h2>
              <p className="leading-relaxed">
                These Terms shall be governed by and construed in accordance with applicable 
                laws, without regard to conflict of law principles.
              </p>
            </section>

            {/* Contact */}
            <section>
              <h2 className="text-xl font-semibold text-foreground mb-4">11. Contact Us</h2>
              <p className="leading-relaxed">
                If you have any questions about these Terms of Use, please contact us at:
              </p>
              <p className="mt-4">
                <a 
                  href="mailto:hello@framerlaunch.com" 
                  className="text-primary hover:underline"
                >
                  hello@framerlaunch.com
                </a>
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default TermsOfUse;
