"use client";

import { createContext, useContext, useState, ReactNode, useEffect, useCallback, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';

/**
 * External member info type returned from the Membership API.
 * No local Member model — all data comes from the external API.
 */
interface ExternalMember {
  memberId: string;
  name: string;
  membershipType: string;
  email: string;
  phone: string;
  active: boolean;
}

interface MembersContextType {
  members: ExternalMember[];
  loading: boolean;
  refreshMembers: () => Promise<void>;
}

const MembersContext = createContext<MembersContextType | undefined>(undefined);

export const MembersProvider = ({ children }: { children: ReactNode }) => {
  const [members, setMembers] = useState<ExternalMember[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchedRef = useRef(false);

  const fetchMembers = useCallback(async (force = false) => {
    if (!force && fetchedRef.current) return;
    setLoading(true);
    try {
      // Members are now managed externally via the Membership API.
      // For now, show an empty list with a message to configure the API.
      // See: /admin/membership-api-config
      fetchedRef.current = true;
    } catch (error) {
      console.error("Error fetching members: ", error);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const refreshMembers = useCallback(async () => {
    fetchedRef.current = false;
    await fetchMembers(true);
  }, [fetchMembers]);

  return (
    <MembersContext.Provider value={{ members, loading, refreshMembers }}>
      {children}
    </MembersContext.Provider>
  );
};

export const useMembers = () => {
  const context = useContext(MembersContext);
  if (context === undefined) {
    throw new Error('useMembers must be used within a MembersProvider');
  }
  return context;
};
