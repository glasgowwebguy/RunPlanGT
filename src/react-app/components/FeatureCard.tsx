import { LucideIcon } from 'lucide-react';

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

export default function FeatureCard({ icon: Icon, title, description }: FeatureCardProps) {
  return (
    <div className="card-gradient rounded-2xl p-8 text-center hover:glow transition-all duration-300">
      <div className="w-16 h-16 accent rounded-2xl flex items-center justify-center mx-auto mb-6">
        <Icon className="w-8 h-8 text-white" />
      </div>
      <h3 className="text-xl font-semibold mb-4">{title}</h3>
      <p className="text-secondary leading-relaxed">{description}</p>
    </div>
  );
}
