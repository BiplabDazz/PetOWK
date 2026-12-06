import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import ChatInterface from "@/components/ChatInterface";
import { useAuth } from "@/context/AuthContext";

const Chat = () => {
  const location = useLocation();
  const { user, openAuthModal } = useAuth();
  const triggeredRef = useRef(false);

  useEffect(() => {
    const requireAuth = (location.state as { requireAuth?: boolean } | null)?.requireAuth;
    if (requireAuth && !user && !triggeredRef.current) {
      triggeredRef.current = true;
      openAuthModal();
    }
    if (user) {
      triggeredRef.current = false;
    }
  }, [location.state, openAuthModal, user]);

  return <ChatInterface />;
};

export default Chat;
