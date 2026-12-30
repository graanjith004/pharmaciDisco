import { LogOut, ShoppingCart, UserRound } from 'lucide-react'
import { memo } from 'react'
import { Link, Route, Routes } from 'react-router'
import { ThemeButton } from '../../app/Shell'
import { useAppDispatch, useAppSelector } from '../../store'
import { signedOut } from '../../store/sessionSlice'
import { shopApi } from './api'
import { StorePage } from './catalog'
import { CartPage, OrderPlacedPage, ProductPage, ProfilePage } from './pages'
import { BackButton, BASE, PincodeBox } from './parts'
import SearchBar from './SearchBar'
import { selectCount } from './slice'
import './shop.css'

/** Sticky, so Back, search and the cart are always one tap away. */
const Header = memo(function Header() {
  const dispatch = useAppDispatch()
  const count = useAppSelector(selectCount) // just the number: adding an item re-renders this badge only
  const name = useAppSelector((s) => s.session.user?.name)
  const { data: profile } = shopApi.useProfileQuery()
  return (
    <header className="mc-header">
      <div className="mc-header-row">
        <BackButton />
        <Link to={BASE} className="mc-logo" aria-label="MediCart home">
          <span className="mc-logo-mark" aria-hidden>+</span><span>MediCart</span>
        </Link>
        <div className="mc-header-search"><SearchBar /></div>
        <div className="mc-header-actions">
          <PincodeBox />
          <Link to={`${BASE}/profile`} className="mc-icon-link">
            {profile?.photoUrl ? <img src={profile.photoUrl} alt="" className="mc-avatar-sm" width={28} height={28} /> : <UserRound size={20} aria-hidden />}
            <span className="mc-icon-label">{name?.split(' ')[0] ?? 'Profile'}</span>
          </Link>
          <Link to={`${BASE}/cart`} className="mc-icon-link mc-cart-link" aria-label={`Cart, ${count} items`}>
            <ShoppingCart size={20} aria-hidden /><span className="mc-icon-label">Cart</span>
            {count > 0 && <span className="mc-cart-badge" aria-hidden>{count}</span>}
          </Link>
          <ThemeButton />
          <button type="button" className="mc-icon-btn" aria-label="Log out" onClick={() => dispatch(signedOut())}><LogOut size={19} aria-hidden /></button>
        </div>
      </div>
    </header>
  )
})

/** The customer's online store: its own layout, not the back-office shell. */
export default function CustomerRoutes() {
  return (
    <div className="mc">
      <Header />
      <main id="main" className="mc-page">
        <Routes>
          <Route index element={<StorePage />} />
          <Route path="product/:id" element={<ProductPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="order/:id" element={<OrderPlacedPage />} />
          <Route path="*" element={<StorePage />} />
        </Routes>
      </main>
    </div>
  )
}
