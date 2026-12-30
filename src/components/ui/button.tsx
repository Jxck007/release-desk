import React from 'react'
import { cn } from '../../lib/utils'
type Props=React.ButtonHTMLAttributes<HTMLButtonElement>&{size?:'sm'|'icon';variant?:'default'|'ghost'}
export const Button=React.forwardRef<HTMLButtonElement,Props>(function Button({className,size,variant='default',...props},ref){return <button ref={ref} className={cn('kibo-btn',variant==='default'?'kibo-active':'',size==='icon'?'kibo-icon':'',className)} {...props}/>})
