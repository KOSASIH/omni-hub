import React from 'react'
import { Layout } from './components/Layout'
import { OnboardingModal } from './components/OnboardingModal'
import { OmniProvider, useOmni } from './context/OmniContext'
import { AboutHelp } from './pages/AboutHelp'
import { AiAssistant } from './pages/AiAssistant'
import { Bank } from './pages/Bank'
import { Dashboard } from './pages/Dashboard'
import { DevHub } from './pages/DevHub'
import { DisputeCenter } from './pages/DisputeCenter'
import { Explorer } from './pages/Explorer'
import { GlobalChat } from './pages/GlobalChat'
import { KycVerification } from './pages/KycVerification'
import { Market } from './pages/Market'
import { MerchantDashboard } from './pages/MerchantDashboard'
import { NodeDashboard } from './pages/NodeDashboard'
import { OmniPayQr } from './pages/OmniPayQr'
import { P2PLending } from './pages/P2PLending'
import { PioneerMap } from './pages/PioneerMap'
import { Profile } from './pages/Profile'
import { RewardsQuest } from './pages/RewardsQuest'
import { Settings } from './pages/Settings'
import { SocialFeed } from './pages/SocialFeed'
import { StakingVault } from './pages/StakingVault'
import { Wallet } from './pages/Wallet'
import { Whitepaper } from './pages/Whitepaper'

const ActiveModuleView: React.FC = () => {
  const { activeModule } = useOmni()

  switch (activeModule) {
    case 'dashboard':
      return <Dashboard />
    case 'explorer':
      return <Explorer />
    case 'bank':
      return <Bank />
    case 'staking':
      return <StakingVault />
    case 'market':
      return <Market />
    case 'disputes':
      return <DisputeCenter />
    case 'merchant':
      return <MerchantDashboard />
    case 'lending':
      return <P2PLending />
    case 'pioneermap':
      return <PioneerMap />
    case 'social':
      return <SocialFeed />
    case 'quests':
      return <RewardsQuest />
    case 'globalchat':
      return <GlobalChat />
    case 'ai':
      return <AiAssistant />
    case 'node':
      return <NodeDashboard />
    case 'wallet':
      return <Wallet />
    case 'payqr':
      return <OmniPayQr />
    case 'kyc':
      return <KycVerification />
    case 'profile':
      return <Profile />
    case 'devhub':
      return <DevHub />
    case 'whitepaper':
      return <Whitepaper />
    case 'settings':
      return <Settings />
    case 'about':
      return <AboutHelp />
    default:
      return <Dashboard />
  }
}

export function App() {
  return (
    <OmniProvider>
      <Layout>
        <ActiveModuleView />
      </Layout>
      <OnboardingModal />
    </OmniProvider>
  )
}

export default App
