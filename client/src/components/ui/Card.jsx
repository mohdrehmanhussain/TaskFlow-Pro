import { motion } from 'framer-motion';

export const Card = ({
  children,
  className = '',
  hover = false,
  glow = false,
  onClick,
  ...props
}) => {
  const Component = hover || onClick ? motion.div : 'div';
  const motionProps =
    hover || onClick
      ? {
          whileHover: { y: -2 },
          transition: { type: 'spring', stiffness: 400, damping: 28 },
        }
      : {};

  return (
    <Component
      onClick={onClick}
      className={`glass-panel rounded-2xl transition-all duration-200 ${glow ? 'glow-ring' : ''} ${onClick ? 'cursor-pointer' : ''} ${className}`}
      {...motionProps}
      {...props}
    >
      {children}
    </Component>
  );
};

export default Card;
