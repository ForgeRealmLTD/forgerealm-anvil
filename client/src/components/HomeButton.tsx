import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function HomeButton() {
  const navigate = useNavigate();

  return (
    <motion.button
      onClick={() => navigate('/')}
      className="group flex items-center gap-1.5 h-10 -ml-1 pr-2 text-gray-300 hover:text-white"
    >
      <svg className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
      </svg>
      <span className="text-sm font-semibold">Home</span>
    </motion.button>
  );
}
