import { Link } from 'react-router-dom'
import Logo from './Logo'
import Icon from './Icon'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo light />
          <p>Handpicked ethnic and contemporary fashion, crafted with love by artisans across India.</p>
          <div className="socials">
            <a href="#" aria-label="Instagram"><Icon name="instagram" size={18} /></a>
            <a href="#" aria-label="Facebook"><Icon name="facebook" size={18} /></a>
            <a href="#" aria-label="WhatsApp"><Icon name="whatsapp" size={18} /></a>
          </div>
        </div>
        <div>
          <h4>Shop</h4>
          <Link to="/products?category=sarees">Sarees</Link>
          <Link to="/products?category=lehengas">Lehengas</Link>
          <Link to="/products?category=kurtis">Kurtis</Link>
          <Link to="/products?category=jewellery">Jewellery</Link>
          <Link to="/products?onSale=true">Sale</Link>
        </div>
        <div>
          <h4>Help</h4>
          <Link to="/orders">Track an order</Link>
          <Link to="/account">My account</Link>
          <span>Shipping &amp; returns</span>
          <span>Size guide</span>
        </div>
        <div>
          <h4>Visit us</h4>
          <span><Icon name="pin" size={15} /> Navia Boutique, Chennai</span>
          <span><Icon name="mail" size={15} /> hello@naviaboutique.com</span>
          <span><Icon name="phone" size={15} /> Mon–Sat, 10am–8pm</span>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Navia Boutique. All rights reserved.</span>
        <span>Made with care in India</span>
      </div>
    </footer>
  )
}
